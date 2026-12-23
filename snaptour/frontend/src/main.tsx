import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { api } from "./api";
import MapView from "./MapView";
import "./index.css";

const services = [
  { kind: "movie", title: "Movie tickets", icon: "🎬", note: "Find your next big-screen moment" },
  { kind: "bus", title: "Bus tickets", icon: "🚌", note: "Go farther, comfortably" },
  { kind: "train", title: "Train tickets", icon: "🚆", note: "Plan your rail journey" },
  { kind: "hotel", title: "Hotels & stays", icon: "🏨", note: "Make yourself at home" },
  { kind: "rental", title: "Vehicle rentals", icon: "🛵", note: "Explore at your own pace" },
  { kind: "tour", title: "Tours & experiences", icon: "🧭", note: "See more of every place" },
];
const today = new Date().toLocaleDateString("en-CA");
const normalizePhone = (value: string) => value.startsWith("+") ? value : value.length === 10 ? `+91${value}` : value;

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [stage, setStage] = useState(token ? "home" : "phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [service, setService] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [city, setCity] = useState("");
  const [fromCity, setFromCity] = useState("");
  const [toCity, setToCity] = useState("");
  const [trainClass, setTrainClass] = useState("Any class");
  const [date, setDate] = useState(today);
  const [qty, setQty] = useState(1);
  const [travellerName, setTravellerName] = useState("");
  const [travellerPhone, setTravellerPhone] = useState("");
  const [pendingListing, setPendingListing] = useState<any | null>(null);
  const [flowStep, setFlowStep] = useState(1);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [guestCount, setGuestCount] = useState(1);
  const [rentalHours, setRentalHours] = useState(4);
  const [showTime, setShowTime] = useState("6:30 PM");
  const [uiLanguage, setUiLanguage] = useState(localStorage.getItem("ui-language") || "en");
  const [theme, setTheme] = useState(localStorage.getItem("ui-theme") || "light");
  const [movieLanguage, setMovieLanguage] = useState("Any language");
  const [movieFormat, setMovieFormat] = useState("2D");
  const [movieGenre, setMovieGenre] = useState("Any genre");
  const [theatre, setTheatre] = useState("PVR · demo theatre");
  const [hotelRoom, setHotelRoom] = useState("Deluxe room");
  const [checkOut, setCheckOut] = useState(today);
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState("Location is off");
  const [tab, setTab] = useState("services");
  const [mine, setMine] = useState<any[]>([]);
  const words: Record<string, Record<string, string>> = {
    en: { discover: "Discover", bookings: "My bookings", explore: "Explore map", next: "Where to next?", choose: "Choose a service and we’ll take it from there.", search: "Search", services: "Services", movie: "Movie tickets", bus: "Bus tickets", train: "Train tickets", hotel: "Hotels & stays", rental: "Vehicle rentals", tour: "Tours & experiences" },
    hi: { discover: "खोजें", bookings: "मेरी बुकिंग", explore: "मैप देखें", next: "अब कहाँ चलें?", choose: "सेवा चुनें और अपनी अगली योजना बनाएँ।", search: "खोजें", services: "सेवाएँ", movie: "फ़िल्म टिकट", bus: "बस टिकट", train: "ट्रेन टिकट", hotel: "होटल और ठहरने की जगह", rental: "वाहन किराया", tour: "टूर और अनुभव" },
    kn: { discover: "ಅನ್ವೇಷಿಸಿ", bookings: "ನನ್ನ ಬುಕ್ಕಿಂಗ್‌ಗಳು", explore: "ನಕ್ಷೆ ನೋಡಿ", next: "ಮುಂದೆ ಎಲ್ಲಿಗೆ?", choose: "ಸೇವೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ, ನಿಮ್ಮ ಮುಂದಿನ ಯೋಜನೆ ರೂಪಿಸಿ.", search: "ಹುಡುಕಿ", services: "ಸೇವೆಗಳು", movie: "ಸಿನಿಮಾ ಟಿಕೆಟ್‌ಗಳು", bus: "ಬಸ್ ಟಿಕೆಟ್‌ಗಳು", train: "ರೈಲು ಟಿಕೆಟ್‌ಗಳು", hotel: "ಹೋಟೆಲ್ ಮತ್ತು ವಸತಿ", rental: "ವಾಹನ ಬಾಡಿಗೆ", tour: "ಪ್ರವಾಸ ಮತ್ತು ಅನುಭವಗಳು" },
  };
  const tr = (key: string) => words[uiLanguage]?.[key] || words.en[key] || key;
  const serviceName = (kind: string) => tr(kind);
  useEffect(() => { localStorage.setItem("ui-language", uiLanguage); document.documentElement.lang = uiLanguage; }, [uiLanguage]);
  useEffect(() => { localStorage.setItem("ui-theme", theme); document.documentElement.dataset.theme = theme; }, [theme]);

  async function sendPhoneOtp(e?: React.FormEvent) {
    e?.preventDefault(); setBusy(true); setMessage("");
    const normalizedPhone = normalizePhone(phone); setPhone(normalizedPhone);
    try { const result = await api("/auth/phone/request-otp", { phone: normalizedPhone }); setStage("otp"); if (result.demo) setOtp(result.demo_otp); setMessage(result.demo ? `Development access enabled. Demo code ${result.demo_otp} is filled in below.` : `We sent a code by SMS to ${normalizedPhone}.`); }
    catch (err: any) { setMessage(err.message); }
    finally { setBusy(false); }
  }
  async function verifyPhoneOtp(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    const normalizedPhone = normalizePhone(phone); setPhone(normalizedPhone);
    try { const result = await api("/auth/phone/verify-otp", { phone: normalizedPhone, otp }); localStorage.setItem("token", result.token); setToken(result.token); setStage("home"); }
    catch (err: any) { setMessage(err.message); }
    finally { setBusy(false); }
  }
  async function loadService(kind: string, point = coordinates) {
    setService(kind); setTab("browse"); setMessage("");
    if (["movie", "hotel", "rental"].includes(kind) && !point && navigator.geolocation) {
      setLocationLabel("Requesting location permission…");
      navigator.geolocation.getCurrentPosition(position => {
        const found = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        setCoordinates(found); setLocationLabel("Using your current location"); void loadService(kind, found);
      }, () => { setLocationLabel("Location permission was denied. Search by city instead."); void loadService(kind, null); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
      return;
    }
    if (kind === "train") { setItems([]); return; }
    const nearby = point ? `&latitude=${point.latitude}&longitude=${point.longitude}` : "";
    const route = kind === "bus" ? `&from_city=${encodeURIComponent(fromCity)}&to_city=${encodeURIComponent(toCity)}` : "";
    const cityQuery = kind === "bus" ? "" : `&city=${encodeURIComponent(city)}`;
    try { setItems(await api(`/listings?kind=${kind}${cityQuery}${route}${nearby}`)); }
    catch (err: any) { setMessage(err.message); }
  }
  function requestLocation() {
    if (!navigator.geolocation) { setLocationLabel("Location is not available in this browser"); return; }
    setLocationLabel("Finding your location…");
    navigator.geolocation.getCurrentPosition(position => {
      const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setCoordinates(point); setLocationLabel("Using your current location");
      void loadService(service, point);
    }, () => setLocationLabel("Location permission was denied. You can still search by city."), { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }
  async function makeBooking(listingId: number) {
    setMessage("");
    try {
      const details = service === "bus" ? { traveller_name: travellerName, traveller_phone: normalizePhone(travellerPhone) } : {};
      const bookingQuantity = service === "movie" || service === "bus" ? Math.max(1, selectedSeats.length) : service === "rental" ? rentalHours : service === "hotel" ? guestCount : qty;
      const b = await api("/bookings", { listing_id: listingId, date, quantity: bookingQuantity, ...details });
      setMessage(`Booking ${b.ref} saved. Payment is pending.`);
      setPendingListing(null);
      setFlowStep(1); setSelectedSeats([]);
    } catch (e: any) { setMessage(e.message); }
  }
  async function loadBookings() {
    try { setMine(await api("/bookings")); } catch (err: any) { setMessage(err.message); }
  }
  useEffect(() => { if (tab === "bookings" && token) loadBookings(); }, [tab, token]);
  useEffect(() => {
    const expired = () => { localStorage.removeItem("token"); setToken(""); setStage("phone"); setTab("services"); setMessage("Your session expired. Please sign in again."); };
    window.addEventListener("auth-expired", expired);
    return () => window.removeEventListener("auth-expired", expired);
  }, []);
  function logout() { localStorage.removeItem("token"); setToken(""); setStage("phone"); setTab("services"); setMessage(""); }

  if (stage !== "home") return <div className={`auth-page ${theme === "dark" ? "theme-dark" : ""}`}>
    <div className="auth-art"><div className="brand"><span className="brand-mark">S</span> SnapTicket</div><div className="art-copy"><p className="eyebrow">YOUR NEXT PLAN STARTS HERE</p><h1>More moments.<br />Less planning.</h1><p>Tickets, stays and experiences, all in one place.</p></div><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><span className="art-ticket">✦ &nbsp; A little more adventure</span></div>
    <main className="auth-panel"><button className="theme-toggle auth-theme-toggle" onClick={()=>setTheme(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>{theme === "dark" ? "☀️ Light" : "🌙 Dark"}</button><div className="mobile-brand"><span className="brand-mark">S</span> SnapTicket</div><div className="auth-card">
      <div className="step-label">{stage === "phone" ? "WELCOME TO SNAP TICKET" : "ONE LAST STEP"}</div>
      <h2>{stage === "phone" ? "Let’s get you going." : "Check your messages."}</h2>
      <p className="muted">{stage === "phone" ? "Enter your phone number and we’ll text you a secure sign-in code." : `Enter the verification code sent to ${phone}.`}</p>
      {stage === "phone" ? <form onSubmit={sendPhoneOtp} className="auth-form"><label htmlFor="phone">Phone number with country code</label><input id="phone" className="field auth-input" type="tel" autoComplete="tel" placeholder="+919876543210 or 10-digit Indian number" required pattern="(?:\+[1-9][0-9]{7,14}|[0-9]{10})" value={phone} onChange={e => setPhone(e.target.value.replace(/[^+0-9]/g, ""))} /><button className="primary-btn" disabled={busy}>{busy ? "Sending code…" : "Continue with phone →"}</button></form> : <form onSubmit={verifyPhoneOtp} className="auth-form"><label htmlFor="otp">Verification code</label><input id="otp" className="field auth-input otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={10} pattern="[0-9]{4,10}" placeholder="000000" required value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))} /><button className="primary-btn" disabled={busy}>{busy ? "Verifying…" : "Verify and continue →"}</button><button type="button" className="text-btn" onClick={() => { setStage("phone"); setOtp(""); setMessage(""); }}>← Change phone number</button><button type="button" className="text-btn" onClick={() => { void sendPhoneOtp(); }}>Send a new code</button></form>}
      {message && <p role="status" className="status-message">{message}</p>}
      <p className="auth-foot">By continuing, you agree to our terms and privacy policy.</p>
    </div></main>
  </div>;

  return <div className={`app-shell ${theme === "dark" ? "theme-dark" : ""}`}><header className="topbar"><button className="brand top-brand" onClick={() => { setTab("services"); setService(""); }}><span className="brand-mark">S</span> SnapTicket</button><nav className="marquee-nav" aria-label="Booking services"><button onClick={()=>{setTab("services");setService("");}}>Browse &amp; Search</button>{["movie","bus","train","hotel","tour"].map(kind=><button key={kind} className={service===kind&&tab==="browse"?"active":""} onClick={()=>loadService(kind)}>{serviceName(kind)}</button>)}<button onClick={()=>setTab("bookings")}>{tr("bookings")}</button></nav><div className="top-actions"><label className="language-picker"><span>Language</span><select aria-label="App language" value={uiLanguage} onChange={e=>setUiLanguage(e.target.value)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="kn">ಕನ್ನಡ</option></select></label><button className="theme-toggle" onClick={()=>setTheme(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>{theme === "dark" ? "☀️ Light" : "🌙 Dark"}</button><span className="user-email">{phone || "You’re signed in"}</span><button className="logout-btn" onClick={logout}>Sign out</button></div></header>
    <div className="workspace"><aside className="service-sidebar"><p className="sidebar-label">DISCOVER SNAP TICKET</p><h2>All services</h2>{services.map(s => <button key={s.kind} className={`sidebar-service ${service === s.kind && tab !== "services" ? "active" : ""}`} onClick={() => loadService(s.kind)}><span>{s.icon}</span>{serviceName(s.kind)}<b>›</b></button>)}<div className="sidebar-suggestion"><span className="suggestion-spark">✦</span><p className="sidebar-label">SUGGESTED</p><h3>Find a stay nearby</h3><p>Compare nearby hotels by distance and guest rating.</p><button onClick={() => loadService("hotel")}>Explore hotels →</button></div></aside>
    <main className="content"><div className="welcome-row"><div><p className="eyebrow">YOUR PLANS, ALL IN ONE PLACE</p><h1>{tab === "services" ? tr("next") : tab === "browse" ? serviceName(service) : tab === "bookings" ? tr("bookings") : tr("explore")}</h1><p className="muted">{tab === "services" ? tr("choose") : "Find something worth looking forward to."}</p></div><span className="welcome-spark">✳</span></div>
      {tab === "services" && <><section className="travel-hero"><div className="travel-hero-copy"><p className="eyebrow">PLAN YOUR NEXT GETAWAY</p><h2>Good journeys<br/>start with a <em>great view.</em></h2><p>Compare routes, find a comfortable stay, and keep your trip in one place.</p><div className="hero-route-form"><input className="field" aria-label="From city" placeholder="From city" value={fromCity} onChange={e=>setFromCity(e.target.value)} /><button className="swap-route" aria-label="Swap route" onClick={()=>{setFromCity(toCity);setToCity(fromCity);}}>↔</button><input className="field" aria-label="To city" placeholder="To city" value={toCity} onChange={e=>setToCity(e.target.value)} /><input className="field" aria-label="Journey date" type="date" min={today} value={date} onChange={e=>setDate(e.target.value)} /><button className="primary-btn" onClick={async()=>{setService("bus");setTab("browse");try{setItems(await api(`/listings?kind=bus&from_city=${encodeURIComponent(fromCity)}&to_city=${encodeURIComponent(toCity)}`));}catch(err:any){setMessage(err.message);}}}>Search buses</button></div></div><div className="travel-hero-scene"><span className="hero-scene-sun"/><span className="hero-scene-train">🚆</span><div className="hero-scene-label"><b>Make the way part of the trip</b><small>Routes · stays · experiences</small></div></div></section><section className="travel-picks"><div className="travel-section-heading"><div><p className="eyebrow">HANDPICKED IDEAS</p><h2>Top picks for getting away</h2></div><span>Sample inspiration · check providers for live availability</span></div><div className="pick-grid"><button className="pick-card pick-rail" onClick={()=>loadService("train")}><span className="pick-visual">🚆</span><span className="pick-copy"><b>Coastal rail escapes</b><small>Explore routes with an authorized provider</small></span><span className="pick-arrow">↗</span></button><button className="pick-card pick-stay" onClick={()=>loadService("hotel")}><span className="pick-visual">🏨</span><span className="pick-copy"><b>Find your kind of stay</b><small>Compare sample stays by destination</small></span><span className="pick-arrow">↗</span></button><button className="pick-card pick-trip" onClick={()=>loadService("tour")}><span className="pick-visual">🧭</span><span className="pick-copy"><b>Ready-made mini trips</b><small>Browse sample tour packages</small></span><span className="pick-arrow">↗</span></button></div></section><div className="travel-section-heading service-heading"><div><p className="eyebrow">ONE PLACE, MANY PLANS</p><h2>Choose a service</h2></div></div><section className="service-grid">{services.map((s, i) => <button key={s.kind} className={`service-card service-${i}`} onClick={() => loadService(s.kind)}><span className="service-icon">{s.icon}</span><span className="service-title">{serviceName(s.kind)}</span><span className="service-note">{s.note}</span><span className="service-arrow">↗</span></button>)}</section></>}
      {tab === "browse" && <>
        <button className="back-link" onClick={() => setTab("services")}>← All services</button>
        {service !== "train" && <div className={`search-row ${service === "bus" ? "bus-search" : ""}`}>
          {service === "bus" ? <div className="route-fields"><label><span>FROM</span><input className="field" placeholder="Leaving from" value={fromCity} onChange={e => setFromCity(e.target.value)} /></label><button className="swap-route" aria-label="Swap route" onClick={() => { setFromCity(toCity); setToCity(fromCity); }}>↔</button><label><span>TO</span><input className="field" placeholder="Going to" value={toCity} onChange={e => setToCity(e.target.value)} /></label></div> : <input className="field" placeholder="City (optional)" value={city} onChange={e => setCity(e.target.value)} />}
          <input className="field" type="date" min={today} value={date} onChange={e => setDate(e.target.value)} />
          <input className="field quantity" type="number" min={1} max={10} aria-label="Quantity" value={qty} onChange={e => setQty(+e.target.value)} />
          <button className="primary-btn search-btn" onClick={() => loadService(service)}>{tr("search")}</button>
        </div>}
        {service === "train" && <section className="train-handoff"><div className="train-symbol">🚆</div><p className="eyebrow">TRAIN SEARCH</p><h2>Search trains with an authorized railway provider</h2><p>Live train schedules, fares and seat availability aren’t connected to SnapTicket yet. We won’t show invented availability.</p><div className="train-search-fields"><input className="field" placeholder="From station" value={fromCity} onChange={e => setFromCity(e.target.value)} /><button className="swap-route" aria-label="Swap stations" onClick={() => { setFromCity(toCity); setToCity(fromCity); }}>↔</button><input className="field" placeholder="To station" value={toCity} onChange={e => setToCity(e.target.value)} /><input className="field" type="date" min={today} value={date} onChange={e => setDate(e.target.value)} /><select className="field" value={trainClass} onChange={e => setTrainClass(e.target.value)}>{["Any class", "Sleeper", "AC 3 Tier", "AC 2 Tier", "AC First Class", "Chair Car"].map(c => <option key={c}>{c}</option>)}</select></div><div className="route-suggestions"><span>Popular sample routes</span>{[["Bengaluru","Mysuru"],["Bengaluru","Chennai"],["Bengaluru","Hyderabad"],["Mysuru","Bengaluru"]].map(([from,to])=><button key={from+to} type="button" onClick={()=>{setFromCity(from);setToCity(to);}}>{from} → {to}</button>)}</div><a className="primary-btn provider-link" href="https://www.irctc.co.in/nget/train-search" target="_blank" rel="noreferrer">Continue to railway provider ↗</a></section>}
        <div className="location-tools"><span>{locationLabel}</span><button className="secondary-btn" onClick={requestLocation}>{coordinates ? "Refresh nearby results" : "Use my location for nearby results"}</button></div>
        {message && <p role="status">{message}</p>}
        {service === "hotel" && coordinates && <p className="recommendation-note">✦ Smart hotel picks ranked by nearby distance and guest rating</p>}
        {service !== "train" && <><p className="sample-inventory-note">Demo listings · sample prices and inventory. No live availability is connected.</p><div className="listing-grid">{items.map(i => <article className={`listing-card listing-${service}`} key={i.id}><div className="listing-art">{services.find(s => s.kind === service)?.icon}</div><div className="listing-info"><span className="listing-kind">{service}</span><h3>{i.name}</h3><p>{service === "bus" && i.origin && i.destination ? `${i.origin} → ${i.destination}` : i.city} · ₹{i.price} each</p>{service === "hotel" && <p className="hotel-meta">★ {Number(i.rating || 4).toFixed(1)} guest rating {i.distance_km != null && `· ${i.distance_km} km away`}</p>}<button className="primary-btn" onClick={() => { setPendingListing(i); setFlowStep(1); }}>{service === "movie" ? "Book tickets" : service === "bus" ? "Choose bus" : "Book now"}</button></div></article>)}</div>
        {!items.length && <div className="empty-state">No listings found. Try another city or route.</div>}</>}
      </>}
      {pendingListing && <div className="modal-backdrop" role="presentation" onClick={() => setPendingListing(null)}><section className="booking-modal flow-modal" role="dialog" aria-modal="true" aria-labelledby="flow-title" onClick={e => e.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setPendingListing(null)}>×</button><p className="eyebrow">{service.toUpperCase()} · STEP {flowStep} OF {service === "movie" ? 6 : service === "bus" ? 3 : service === "hotel" ? 4 : 2}</p><div className="flow-progress"><i style={{width:`${flowStep / (service === "movie" ? 6 : service === "bus" ? 3 : service === "hotel" ? 4 : 2) * 100}%`}} /></div>
        <h2 id="flow-title">{service === "movie" ? ["Choose movie preferences","Choose a theatre","Choose date and showtime","Select seats","Enter your details","Review and confirm"][flowStep-1] : flowStep === 1 && service === "bus" ? "Select seats" : flowStep === 1 ? service === "rental" ? "Set rental duration" : service === "hotel" ? ["Choose your stay dates","Select a room","Guest details","Review booking"][flowStep-1] : "Review details" : flowStep === 2 && service === "bus" ? "Passenger details" : service === "hotel" ? ["Choose your stay dates","Select a room","Guest details","Review booking"][flowStep-1] : "Review booking"}</h2><p className="muted"><b>{pendingListing.name}</b> · {pendingListing.city} · {date}</p>
        {service === "movie" && flowStep === 1 && <><p className="flow-caption">Choose preferences for this sample movie listing.</p><label htmlFor="movie-language">Movie language</label><select id="movie-language" className="field" value={movieLanguage} onChange={e=>setMovieLanguage(e.target.value)}>{["Any language","English","Hindi","Kannada","Tamil","Telugu"].map(x=><option key={x}>{x}</option>)}</select><label htmlFor="movie-format">Format</label><select id="movie-format" className="field" value={movieFormat} onChange={e=>setMovieFormat(e.target.value)}>{["2D","3D","IMAX","4DX"].map(x=><option key={x}>{x}</option>)}</select><label htmlFor="movie-genre">Genre</label><select id="movie-genre" className="field" value={movieGenre} onChange={e=>setMovieGenre(e.target.value)}>{["Any genre","Action","Comedy","Drama","Thriller","Family"].map(x=><option key={x}>{x}</option>)}</select></>}
        {service === "movie" && flowStep === 2 && <><p className="flow-caption">Sample theatre categories. These locations are not live inventory.</p><label htmlFor="theatre">Theatre</label><select id="theatre" className="field" value={theatre} onChange={e=>setTheatre(e.target.value)}>{["PVR Orion Mall · Bengaluru · sample","INOX Garuda Mall · Bengaluru · sample","Cinépolis Forum · Bengaluru · sample","IMAX Demo Screen · Bengaluru · sample","Dhvani Theatre · Mysuru · sample"].map(x=><option key={x}>{x}</option>)}</select></>}
        {service === "movie" && flowStep === 3 && <><label htmlFor="movie-date">Show date</label><input id="movie-date" className="field" type="date" min={today} value={date} onChange={e=>setDate(e.target.value)} /><label htmlFor="show-time">Showtime (sample)</label><select id="show-time" className="field" value={showTime} onChange={e=>setShowTime(e.target.value)}>{["12:00 PM","3:15 PM","6:30 PM","9:45 PM"].map(t=><option key={t}>{t}</option>)}</select></>}
        {(service === "movie" && flowStep === 4 || service === "bus" && flowStep === 1) && <><p className="flow-caption">Sample seat layout. Occupancy is not live.</p><div className="seat-legend"><span>Available</span><span>Selected</span><span>Occupied</span></div><div className="seat-grid">{Array.from({length:24},(_,n)=>{const seat=`${String.fromCharCode(65+Math.floor(n/6))}${n%6+1}`,occupied=[2,7,13,20].includes(n),chosen=selectedSeats.includes(seat);return <button key={seat} disabled={occupied} className={`seat ${occupied?"occupied":chosen?"chosen":""}`} onClick={()=>setSelectedSeats(old=>chosen?old.filter(x=>x!==seat):[...old,seat])}>{seat}</button>})}</div><p className="flow-caption">Selected seats: {selectedSeats.join(", ") || "none"}</p><aside className="seat-checkout-panel"><span>YOUR SELECTION</span><b>{selectedSeats.length || 0} seat(s)</b><small>{selectedSeats.join(", ") || "Choose seats to continue"}</small><strong>₹{pendingListing.price * selectedSeats.length}</strong></aside></>}
        {service === "movie" && flowStep === 5 && <><label htmlFor="traveller-name">Ticket holder name</label><input id="traveller-name" className="field" placeholder="Full name" autoComplete="name" value={travellerName} onChange={e=>setTravellerName(e.target.value)} /><label htmlFor="traveller-phone">Contact phone</label><input id="traveller-phone" className="field" placeholder="Phone number" type="tel" value={travellerPhone} onChange={e=>setTravellerPhone(e.target.value.replace(/[^+0-9]/g,""))} /></>}
        {service === "bus" && flowStep === 2 && <><label htmlFor="traveller-name">Passenger name</label><input id="traveller-name" className="field" placeholder="Full name" value={travellerName} onChange={e=>setTravellerName(e.target.value)} /><label htmlFor="traveller-phone">Contact phone</label><input id="traveller-phone" className="field" placeholder="9035613397 or +919035613397" type="tel" value={travellerPhone} onChange={e=>setTravellerPhone(e.target.value.replace(/[^+0-9]/g,""))} /></>}
        {flowStep === 1 && service === "hotel" && <><label htmlFor="guest-count">Guests</label><input id="guest-count" className="field" type="number" min="1" max="8" value={guestCount} onChange={e=>setGuestCount(+e.target.value)} /><label htmlFor="hotel-checkin">Check-in</label><input id="hotel-checkin" className="field" type="date" min={today} value={date} onChange={e=>setDate(e.target.value)} /><label htmlFor="hotel-checkout">Check-out</label><input id="hotel-checkout" className="field" type="date" min={date} value={checkOut} onChange={e=>setCheckOut(e.target.value)} /><p className="flow-caption">Sample dates and availability.</p></>}
        {flowStep === 2 && service === "hotel" && <div className="room-options"><p className="flow-caption">Choose a sample room · ₹{pendingListing.price} per night</p>{["Standard room","Deluxe room","Family suite"].map((room,index)=><button type="button" key={room} className={`room-option ${hotelRoom===room?"selected":""}`} onClick={()=>setHotelRoom(room)}><span><b>{room}</b><small>{["Queen bed · 2 guests","King bed · breakfast included","Two beds · up to 4 guests"][index]}</small></span><strong>₹{pendingListing.price}<small> / night</small></strong></button>)}</div>}{flowStep === 3 && service === "hotel" && <><label htmlFor="hotel-guest-name">Lead guest name</label><input id="hotel-guest-name" className="field" placeholder="Full name" value={travellerName} onChange={e=>setTravellerName(e.target.value)} /><label htmlFor="hotel-guest-phone">Contact phone</label><input id="hotel-guest-phone" className="field" type="tel" placeholder="Phone number" value={travellerPhone} onChange={e=>setTravellerPhone(e.target.value.replace(/[^+0-9]/g,""))} /></>}{flowStep === 1 && service === "rental" && <><label htmlFor="rental-hours">Rental duration (hours)</label><input id="rental-hours" className="field" type="number" min="1" max="72" value={rentalHours} onChange={e=>setRentalHours(+e.target.value)} /><p className="flow-caption">Pickup date: {date}. Vehicle availability is sample only.</p></>}
        {flowStep === (service === "movie" ? 6 : service === "bus" ? 3 : service === "hotel" ? 4 : 2) && <div className="flow-summary"><p>{service === "movie" ? `${theatre} · ${movieLanguage} · ${movieFormat} · ${movieGenre} · ${showTime} · ${selectedSeats.length} seat(s)` : service === "bus" ? `${selectedSeats.length} seat(s)` : service === "rental" ? `${rentalHours} hour(s)` : service === "hotel" ? `${hotelRoom} · ${guestCount} guest(s) · ${date} to ${checkOut}` : `${guestCount} guest(s)`}<b>₹{pendingListing.price * (service === "movie" || service === "bus" ? Math.max(1,selectedSeats.length) : service === "rental" ? rentalHours : guestCount)}</b></p><p>Taxes and fees<b>Not connected</b></p><p className="flow-total">Payment<b>Unavailable</b></p><p className="flow-caption">No payment gateway is connected. Saving creates a booking marked pending payment.</p></div>}
        <div className="flow-actions">{flowStep>1&&<button className="secondary-btn" onClick={()=>setFlowStep(flowStep-1)}>Back</button>}{flowStep < (service === "movie" ? 6 : service === "bus" ? 3 : service === "hotel" ? 4 : 2) ? <button className="primary-btn" disabled={(service === "movie" && flowStep===4 || service === "bus" && flowStep===1)&&!selectedSeats.length} onClick={()=>setFlowStep(flowStep+1)}>Continue</button> : <button className="primary-btn" disabled={(service === "bus" && (!travellerName.trim() || !/^(?:\+[1-9][0-9]{7,14}|[0-9]{10})$/.test(travellerPhone))) || (service === "movie" && !travellerName.trim()) || (service === "hotel" && !travellerName.trim())} onClick={()=>void makeBooking(pendingListing.id)}>Save pending booking</button>}</div></section></div>}{tab === "bookings" && <div className="booking-list">{mine.map(b => <article className="booking-card" key={b.id}><div><span className="listing-kind">{b.ref} · {b.status}</span><h3>{b.name}</h3><p>{b.date} · {b.quantity} ticket(s) · ₹{b.total}</p>{b.traveller_name && <p>Traveller: {b.traveller_name} · {b.traveller_phone}</p>}</div>{b.status !== "CANCELLED" && <button className="text-btn" onClick={async () => { try { await api(`/bookings/${b.id}/cancel`, undefined, "POST"); loadBookings(); } catch (e: any) { setMessage(e.message); } }}>Cancel booking</button>}</article>)}{!mine.length && <div className="empty-state">Your bookings will appear here.</div>}</div>}
      {tab === "map" && <MapView />}
    </main></div><nav className="bottom-nav"><button className={tab === "services" || tab === "browse" ? "active" : ""} onClick={() => setTab("services")}><span>🏠</span>{tr("services")}</button><button className={tab === "map" ? "active" : ""} onClick={() => setTab("map")}><span>📍</span>{tr("explore")}</button><button className={tab === "bookings" ? "active" : ""} onClick={() => setTab("bookings")}><span>🚆</span>{tr("bookings")}</button></nav>
  </div>;
}
createRoot(document.getElementById("root")!).render(<App />);
