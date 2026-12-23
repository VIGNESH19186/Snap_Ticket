import os, secrets, datetime as dt, math
from pathlib import Path
import urllib.parse, urllib.request, urllib.error, json
import bcrypt, jwt
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, Header
from pydantic import BaseModel, Field

# Load local settings before importing modules that read environment variables.
load_dotenv(Path(__file__).with_name(".env"))

from db import Session, User, Listing, Booking, init

SECRET = os.getenv("JWT_SECRET") or secrets.token_hex(32)  # set it to keep logins across restarts
app = FastAPI(title="SnapTicket API")
init()

class PhoneRequest(BaseModel):
    phone: str = Field(pattern=r"^\+[1-9][0-9]{7,14}$")

class PhoneVerify(PhoneRequest):
    otp: str = Field(pattern=r"^[0-9]{4,10}$")

def twilio_verify(phone, code=None):
    sid, auth, service = os.getenv("TWILIO_ACCOUNT_SID"), os.getenv("TWILIO_AUTH_TOKEN"), os.getenv("TWILIO_VERIFY_SERVICE_SID")
    if not sid or not auth or not service:
        raise HTTPException(503, "Phone sign-in is not configured. Set the Twilio Verify values in backend/.env.")
    base = f"https://verify.twilio.com/v2/Services/{service}/Verifications"
    url, fields = (base + "/VerificationCheck", {"To": phone, "Code": code}) if code else (base, {"To": phone, "Channel": "sms"})
    request = urllib.request.Request(url, data=urllib.parse.urlencode(fields).encode(), method="POST")
    request.add_header("Authorization", "Basic " + __import__("base64").b64encode(f"{sid}:{auth}".encode()).decode())
    request.add_header("Content-Type", "application/x-www-form-urlencoded")
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            return json.loads(response.read())
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="ignore")
        raise HTTPException(502, "SMS provider rejected the request. Check your Twilio settings and phone number.")
    except (urllib.error.URLError, TimeoutError):
        raise HTTPException(502, "Could not contact the SMS provider. Try again shortly.")

def demo_phone(phone):
    return (os.getenv("APP_ENV", "production").lower() == "development"
            and os.getenv("DEMO_OTP_ENABLED", "false").lower() == "true"
            and phone == os.getenv("DEMO_PHONE"))

@app.post("/api/auth/phone/request-otp")
def request_phone_otp(data: PhoneRequest):
    if demo_phone(data.phone):
        return {"message": "Demo code ready", "demo": True, "demo_otp": os.getenv("DEMO_OTP", "")}
    twilio_verify(data.phone)
    return {"message": "Code sent"}

@app.post("/api/auth/phone/verify-otp")
def verify_phone_otp(data: PhoneVerify):
    if demo_phone(data.phone):
        if not secrets.compare_digest(data.otp, os.getenv("DEMO_OTP", "")):
            raise HTTPException(401, "That demo code is incorrect.")
    else:
        result = twilio_verify(data.phone, data.otp)
        if result.get("status") != "approved":
            raise HTTPException(401, "That code is incorrect or expired. Request a new one.")
    with Session.begin() as s:
        u = s.query(User).filter_by(phone=data.phone).first()
        if not u:
            # User.email predates phone sign-in and remains required by existing databases.
            internal_email = data.phone.replace("+", "") + "@phone.snapticket.invalid"
            u = User(email=internal_email, phone=data.phone, password=bcrypt.hashpw(secrets.token_bytes(32), bcrypt.gensalt()).decode())
            s.add(u); s.flush()
        return token(u.id)

class NewBooking(BaseModel):
    listing_id: int
    date: dt.date
    quantity: int = Field(ge=1, le=10)
    traveller_name: str | None = Field(default=None, min_length=1, max_length=120)
    traveller_phone: str | None = Field(default=None, pattern=r"^\+[1-9][0-9]{7,14}$")

def token(uid):
    exp = dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=12)
    return {"token": jwt.encode({"sub": str(uid), "exp": exp}, SECRET, "HS256")}

def user_id(authorization: str = Header("")):
    try: return int(jwt.decode(authorization.removeprefix("Bearer "), SECRET, ["HS256"])["sub"])
    except Exception: raise HTTPException(401, "Please log in")

def row(o): return {c.name: getattr(o, c.name) for c in o.__table__.columns}

@app.get("/api/listings")
def listings(kind: str = "", city: str = "", from_city: str = "", to_city: str = "", latitude: float | None = None, longitude: float | None = None):
    with Session() as s:
        q = s.query(Listing)
        if kind: q = q.filter_by(kind=kind)
        if city: q = q.filter(Listing.city.ilike(f"%{city}%"))
        if from_city: q = q.filter(Listing.origin.ilike(from_city.strip()))
        if to_city: q = q.filter(Listing.destination.ilike(to_city.strip()))
        found = list(q)
        results = []
        for item in found:
            result = row(item)
            if latitude is not None and longitude is not None and item.latitude is not None and item.longitude is not None:
                lat1, lat2 = math.radians(latitude), math.radians(item.latitude)
                dlat, dlon = lat2 - lat1, math.radians(item.longitude - longitude)
                a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
                distance_km = 6371 * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
                result["distance_km"] = round(distance_km, 1)
                result["recommendation_score"] = round(item.rating * 2 + max(0, 5 - distance_km) * 0.6, 2)
            results.append(result)
        if kind == "hotel" and latitude is not None and longitude is not None:
            results.sort(key=lambda x: x.get("recommendation_score", 0), reverse=True)
        elif latitude is not None and longitude is not None:
            results.sort(key=lambda x: x.get("distance_km", float("inf")))
        elif kind == "hotel":
            results.sort(key=lambda x: x["rating"], reverse=True)
        return results

@app.post("/api/bookings")
def book(b: NewBooking, uid: int = Depends(user_id)):
    if b.date < dt.date.today(): raise HTTPException(422, "Choose today or a later date")
    with Session.begin() as s:
        item = s.get(Listing, b.listing_id)
        if not item: raise HTTPException(404, "Listing not found")
        if item.kind == "bus" and (not b.traveller_name or not b.traveller_phone):
            raise HTTPException(422, "Traveller name and phone number are required for bus bookings")
        x = Booking(ref="ST-" + secrets.token_hex(5).upper(), user_id=uid, listing_id=item.id,
                    date=b.date, quantity=b.quantity, total=item.price * b.quantity,
                    traveller_name=b.traveller_name.strip() if b.traveller_name else None,
                    traveller_phone=b.traveller_phone)
        s.add(x); s.flush()
        return row(x)

@app.get("/api/bookings")
def mine(uid: int = Depends(user_id)):
    with Session() as s:
        q = s.query(Booking, Listing).join(Listing, Listing.id == Booking.listing_id).filter(Booking.user_id == uid)
        return [{**row(b), "name": l.name} for b, l in q]

@app.post("/api/bookings/{bid}/cancel")
def cancel(bid: int, uid: int = Depends(user_id)):
    with Session.begin() as s:
        b = s.get(Booking, bid)
        if not b or b.user_id != uid: raise HTTPException(404, "Booking not found")
        b.status = "CANCELLED"
        return row(b)
