import os, datetime as dt
from sqlalchemy import create_engine, String, ForeignKey, inspect, text, Float
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

URL = os.getenv("DATABASE_URL", "sqlite:///snaptour.db")
engine = create_engine(URL, connect_args={"check_same_thread": False} if URL.startswith("sqlite") else {})
Session = sessionmaker(engine)

class Base(DeclarativeBase): pass

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(200), unique=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(20), unique=True, index=True, nullable=True)
    password: Mapped[str] = mapped_column(String(100))

class Listing(Base):
    __tablename__ = "listings"
    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(20), index=True)
    name: Mapped[str] = mapped_column(String(120))
    city: Mapped[str] = mapped_column(String(80), index=True)
    price: Mapped[int]
    rating: Mapped[float] = mapped_column(Float, default=4.0)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    origin: Mapped[str | None] = mapped_column(String(80), nullable=True)
    destination: Mapped[str | None] = mapped_column(String(80), nullable=True)

class Booking(Base):
    __tablename__ = "bookings"
    id: Mapped[int] = mapped_column(primary_key=True)
    ref: Mapped[str] = mapped_column(String(20), unique=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("listings.id"))
    date: Mapped[dt.date]
    quantity: Mapped[int]
    total: Mapped[int]
    traveller_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    traveller_phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="PENDING_PAYMENT")

def init():
    Base.metadata.create_all(engine)
    # Add the optional phone identifier to databases created before phone sign-in.
    if "phone" not in {column["name"] for column in inspect(engine).get_columns("users")}:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE users ADD COLUMN phone VARCHAR(20)"))
            connection.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_phone ON users (phone)"))
    booking_columns = {column["name"] for column in inspect(engine).get_columns("bookings")}
    with engine.begin() as connection:
        if "traveller_name" not in booking_columns:
            connection.execute(text("ALTER TABLE bookings ADD COLUMN traveller_name VARCHAR(120)"))
        if "traveller_phone" not in booking_columns:
            connection.execute(text("ALTER TABLE bookings ADD COLUMN traveller_phone VARCHAR(20)"))
    listing_columns = {column["name"] for column in inspect(engine).get_columns("listings")}
    with engine.begin() as connection:
        if "rating" not in listing_columns:
            connection.execute(text("ALTER TABLE listings ADD COLUMN rating FLOAT NOT NULL DEFAULT 4.0"))
        if "latitude" not in listing_columns:
            connection.execute(text("ALTER TABLE listings ADD COLUMN latitude FLOAT"))
        if "longitude" not in listing_columns:
            connection.execute(text("ALTER TABLE listings ADD COLUMN longitude FLOAT"))
        if "origin" not in listing_columns:
            connection.execute(text("ALTER TABLE listings ADD COLUMN origin VARCHAR(80)"))
        if "destination" not in listing_columns:
            connection.execute(text("ALTER TABLE listings ADD COLUMN destination VARCHAR(80)"))
        connection.execute(text("UPDATE listings SET latitude=12.9716, longitude=77.5946, rating=4.4 WHERE name='Demo City Hotel'"))
        connection.execute(text("UPDATE listings SET latitude=15.2993, longitude=74.1240, rating=4.7 WHERE name='Demo Beach Stay'"))
        connection.execute(text("UPDATE listings SET latitude=12.9716, longitude=77.5946 WHERE city='Bengaluru' AND latitude IS NULL"))
        connection.execute(text("UPDATE listings SET latitude=12.2958, longitude=76.6394 WHERE city='Mysuru' AND latitude IS NULL"))
        connection.execute(text("UPDATE listings SET latitude=15.2993, longitude=74.1240 WHERE city='Goa' AND latitude IS NULL"))
        connection.execute(text("UPDATE listings SET origin='Bengaluru', destination='Goa' WHERE name='Demo AC Sleeper to Goa'"))
        connection.execute(text("UPDATE listings SET origin='Bengaluru', destination='Mysuru' WHERE name='Demo Seater to Mysuru'"))
    with Session.begin() as s:
        seed_listings = [
            ("movie","Demo IMAX Show","Bengaluru",450,4.4,12.9716,77.5946,None,None), ("movie","Demo 2D Show","Mysuru",200,4.1,12.2958,76.6394,None,None),
            ("bus","Demo AC Sleeper to Goa","Bengaluru",1200,4.3,12.9716,77.5946,"Bengaluru","Goa"), ("bus","Demo Seater to Mysuru","Bengaluru",250,4.0,12.9716,77.5946,"Bengaluru","Mysuru"),
            ("hotel","Demo City Hotel","Bengaluru",2500,4.4,12.9716,77.5946,None,None), ("hotel","Demo Beach Stay","Goa",3200,4.7,15.2993,74.1240,None,None),
            ("rental","Demo Scooter (per day)","Goa",450,4.2,15.2993,74.1240,None,None), ("tour","Demo Heritage Walk","Mysuru",600,4.6,12.2958,76.6394,None,None),
            # Sample catalogue entries. They are not provider inventory or live schedules.
            ("movie","Interstellar (sample listing)","Bengaluru",350,4.8,12.9716,77.5946,None,None),
            ("movie","Inception (sample listing)","Bengaluru",300,4.7,12.9716,77.5946,None,None),
            ("movie","Spider-Man: Across the Spider-Verse (sample listing)","Bengaluru",320,4.6,12.9716,77.5946,None,None),
            ("movie","Kantara (sample listing)","Mysuru",220,4.5,12.2958,76.6394,None,None),
            ("movie","Dune: Part Two (sample listing)","Bengaluru",400,4.7,12.9716,77.5946,None,None),
            ("bus","Demo Volvo AC Sleeper to Hyderabad","Bengaluru",1450,4.4,12.9716,77.5946,"Bengaluru","Hyderabad"),
            ("bus","Demo AC Seater to Chennai","Bengaluru",850,4.1,12.9716,77.5946,"Bengaluru","Chennai"),
            ("bus","Demo Sleeper to Pune","Bengaluru",1800,4.2,12.9716,77.5946,"Bengaluru","Pune"),
            ("bus","Demo Express to Coorg","Mysuru",500,4.0,12.2958,76.6394,"Mysuru","Coorg"),
            ("tour","Coorg Hills and Coffee Trail · 2 days (sample package)","Coorg",4800,4.7,12.3375,75.8069,None,None),
            ("tour","Goa Beach Weekend · 3 days (sample package)","Goa",7200,4.6,15.2993,74.1240,None,None),
            ("tour","Mysuru Heritage Day (sample package)","Mysuru",1800,4.5,12.2958,76.6394,None,None),
            ("tour","Bengaluru City Highlights (sample package)","Bengaluru",2200,4.3,12.9716,77.5946,None,None),
        ]
        for kind, name, city, price, rating, lat, lon, origin, destination in seed_listings:
            if not s.query(Listing).filter_by(name=name).first():
                s.add(Listing(kind=kind, name=name, city=city, price=price, rating=rating, latitude=lat, longitude=lon, origin=origin, destination=destination))
