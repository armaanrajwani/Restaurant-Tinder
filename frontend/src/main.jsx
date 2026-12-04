import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, Bookmark, ChevronDown, Compass, Heart, History, MapPin, SlidersHorizontal, Sparkles, Store, UserRound, Utensils, X } from 'lucide-react';
import { api, readLocal, storeLocal } from './api';
import { demoRestaurants, swipeLabels } from './demo';
import { Account, Details, Owner, Modal, AddRestaurant, Achievements, ClosureBanner } from './panels';
import './style.css';

const sections = [[Compass, 'Discover'], [Bookmark, 'Saved'], [History, 'Activity']];
const choices = [[Heart, 'liked'], [X, 'disliked'], [Compass, 'havent_been_interested'], [X, 'havent_been_not_interested']];

function Photo({ restaurant, ...props }) {
  return <img {...props} src={restaurant.image_url || '/photos/cover.jpg'} alt=""
    onError={event => { if (!event.currentTarget.src.endsWith('/photos/cover.jpg')) event.currentTarget.src = '/photos/cover.jpg'; }} />;
}

function App() {
  const [session, setSession] = useState(() => readLocal('session', null));
  const [catalog, setCatalog] = useState(null);
  const [offline, setOffline] = useState(false);
  const [demo, setDemo] = useState(false);
  const [reload, setReload] = useState(0);
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [section, setSection] = useState('Discover');
  const [modal, setModal] = useState(null);
  const [cuisine, setCuisine] = useState('');
  const [price, setPrice] = useState('');
  const [demoSwipes, setDemoSwipes] = useState(() => readLocal('demo-swipes', []));
  const [demoSaved, setDemoSaved] = useState(() => readLocal('demo-saved', []));
  const [accountData, setAccountData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const gesture = useRef(null);
  const token = session?.token;
  const knownCatalog = useRef(null);
  const activeRef = useRef(null);
  const [priority, setPriority] = useState([]);
  const [held, setHeld] = useState(null);
  const [dismissed, setDismissed] = useState([]);
  useEffect(() => {
    knownCatalog.current = null; setPriority([]); setHeld(null); setDismissed([]);
  }, [token]);
  function receiveCatalog(result) {
    const ids = new Set(result.map(r => r.restaurant_id));
    if (knownCatalog.current) {
      const added = result.filter(r => !knownCatalog.current.has(r.restaurant_id));
      if (added.length) {
        if (activeRef.current) setHeld(old => old ?? activeRef.current?.restaurant_id ?? null);
        setPriority(old => [...new Set([...added.map(r => r.restaurant_id), ...old])]);
      }
    }
    knownCatalog.current = ids;
    setCatalog(result);
  }
  useEffect(() => {
    if (!token || session.role !== 'customer' || demo) return;
    let stopped = false, pending = false;
    const timer = setInterval(async () => {
      if (pending) return;
      pending = true;
      try { const result = await api('/restaurants/'); if (!stopped) receiveCatalog(result); }
      catch {} finally { pending = false; }
    }, 2000);
    return () => { stopped = true; clearInterval(timer); };
  }, [token, session?.role, demo]);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort('timeout'), 4500);
    api('/restaurants/', { signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return;
      receiveCatalog(result);
      setOffline(false);
    }).catch(() => {
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') return;
      setOffline(true);
      setDemo(true);
    }).finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [catalogRevision]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const options = { token, signal: controller.signal };
    const requests = [api('/auth/me', options)];
    if (session.role === 'customer') requests.push(
      api('/restaurants/recommended', options), api('/saved/me', options),
      api('/swipes/me', options), api('/swipes/remaining', options),
    );
    Promise.all(requests).then(([user, deck, saved, swipes, quota]) => {
      if (controller.signal.aborted) return;
      setProfile(user);
      setAccountData({ deck, saved: saved?.map(item => item.restaurant_id), swipes, quota });
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error.status === 401) {
        storeLocal('session', null);
        setSession(null);
        setAccountData(null);
        setProfile(null);
        setNotice('Your session expired. Sign in again to continue.');
      } else setNotice(error.message);
    });
    return () => controller.abort();
  }, [session, token, reload]);

  const restaurants = demo ? demoRestaurants : catalog || [];
  const swipes = demo ? demoSwipes : accountData?.swipes || [];
  const saved = demo ? demoSaved : accountData?.saved || [];
  const deck = (demo || !token || session.role === 'owner' ? restaurants : accountData?.deck || [])
    .filter(restaurant => !swipes.some(item => item.restaurant_id === restaurant.restaurant_id));
  const matches = deck.filter(restaurant => (!cuisine || restaurant.cuisine === cuisine) && (!price || restaurant.price_range === price));
  const priorityCards = priority.map(id => restaurants.find(r => r.restaurant_id === id)).filter(r => r && !dismissed.includes(r.restaurant_id) && !swipes.some(s => s.restaurant_id === r.restaurant_id));
  const heldCard = held && !dismissed.includes(held) && !swipes.some(s => s.restaurant_id === held) ? restaurants.find(r => r.restaurant_id === held) : null;
  const active = !demo && session?.role === 'customer' ? heldCard || priorityCards[0] || (accountData?.quota?.remaining !== 0 ? matches.find(r => !dismissed.includes(r.restaurant_id)) : null) : matches[0];
  activeRef.current = active;
  const cuisines = [...new Set(restaurants.map(item => item.cuisine).filter(Boolean))].sort();
  const byId = new Map(restaurants.map(item => [item.restaurant_id, item]));
  const remaining = demo ? matches.length : accountData?.quota?.remaining;
  const limitReached = !demo && remaining === 0;
  const hasFilters = Boolean(cuisine || price);
  const isLoading = !demo && (!catalog || (session?.role === 'customer' && !accountData && !notice));

  function signIn(nextSession) {
    storeLocal('session', nextSession);
    setAccountData(null);
    setProfile(null);
    setSession(nextSession);
    setDemo(false);
    setModal(null);
    setSection(nextSession.role === 'owner' ? 'Owner dashboard' : 'Discover');
    setCatalogRevision(value => value + 1);
  }

  async function run(action) {
    if (busy) return;
    setBusy(true);
    setNotice('');
    try { await action(); }
    catch (error) {
      if (error.status === 401) {
        signOut();
        setModal({ type: 'account' });
        setNotice('Your session expired. Sign in again to continue.');
      } else {
        setNotice(error.message);
        if (error.status === 429) setReload(value => value + 1);
      }
    } finally { setBusy(false); }
  }

  function signOut() {
    storeLocal('session', null);
    setSession(null);
    setProfile(null);
    setAccountData(null);
    setSection('Discover');
    setNotice('');
    setModal(null);
  }

  function requireCustomer(reason) {
    if (demo) return true;
    if (session?.role === 'customer' && accountData) return true;
    if (session?.role === 'customer') {
      setNotice('Your restaurant activity is still loading. Please try again.');
      return false;
    }
    setModal({ type: 'account', reason });
    return false;
  }

  function swipe(type) {
    if (!active || !requireCustomer() || (!demo && remaining === 0)) return;
    const restaurant_id = active.restaurant_id;
    run(async () => {
      if (demo) {
        const next = [{ restaurant_id, swipe_type: type }, ...demoSwipes];
        storeLocal('demo-swipes', next);
        setDemoSwipes(next);
      } else {
        const result = await api('/swipes/', { token, method: 'POST', body: { restaurant_id, swipe_type: type } });
        setAccountData(data => ({ ...data, swipes: [result, ...data.swipes.filter(item => item.restaurant_id !== restaurant_id)], quota: { ...data.quota, remaining: Math.max(0, data.quota.remaining - 1) } }));
        setReload(value => value + 1);
      }
    });
  }

  function toggleSaved(restaurant_id) {
    if (!requireCustomer('save')) return;
    const remove = saved.includes(restaurant_id);
    const next = remove ? saved.filter(id => id !== restaurant_id) : [restaurant_id, ...saved];
    run(async () => {
      if (demo) {
        storeLocal('demo-saved', next);
        setDemoSaved(next);
      } else {
        await api(remove ? `/saved/${restaurant_id}` : '/saved/', {
          token, method: remove ? 'DELETE' : 'POST', body: remove ? undefined : { restaurant_id },
        });
        setAccountData(data => ({ ...data, saved: next }));
        setReload(value => value + 1);
      }
    });
  }

  function resetDemo() {
    storeLocal('demo-swipes', []);
    setDemoSwipes([]);
    setCuisine('');
    setPrice('');
  }

  function go(next) {
    setSection(next);
    setNotice('');
  }

  useEffect(() => {
    function handleKey(event) {
      if (event.defaultPrevented || event.repeat || modal || section !== 'Discover' ||
          event.target.closest('button, input, textarea, select, [contenteditable]')) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        swipe(event.key === 'ArrowRight' ? 'liked' : 'disliked');
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  return <div className="app">
    <header className="top"><div className="top-inner">
      <button className="brand" onClick={() => go('Discover')} aria-label="Dishr home"><span><Utensils size={20} /></span>dishr<span className="period">.</span></button>
      <nav aria-label="Main navigation">{sections.map(([Icon, label]) => <button key={label} className={section === label ? 'selected' : ''} aria-current={section === label ? 'page' : undefined} onClick={() => go(label)}><Icon size={17}/><span>{label}</span>{label === 'Saved' && saved.length > 0 && <small>{saved.length}</small>}</button>)}</nav>
      <button className="account" onClick={() => setModal({ type: 'account' })}><UserRound size={17}/><span>{profile?.username || 'Sign in'}</span></button>
    </div></header>

    <main>
      {section === 'Discover' ? <>
        <div className="heading">
          <div className="location"><MapPin size={15}/> Halifax, Nova Scotia</div>
          <h1>Find your next <em>bite.</em></h1>
          <p>Discover Halifax restaurants, one swipe at a time.</p>
        </div>
        {!demo && <button className="outline" onClick={() => { if (requireCustomer("add")) setModal({type: "add"}); }}>+ Add a restaurant</button>}
        <div className="filters" aria-label="Restaurant filters">
          <SlidersHorizontal size={18} className="filters-icon"/>
          <label><span className="sr-only">Cuisine</span><select value={cuisine} onChange={event => setCuisine(event.target.value)}><option value="">All cuisines</option>{cuisines.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={14}/></label>
          <label>
            <span className="sr-only">Price</span>
            <select value={price} onChange={event => setPrice(event.target.value)}>
              <option value="">Any price</option>
              {['$', '$$', '$$$', '$$$$'].map(value => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
            <ChevronDown size={14}/>
          </label>
        </div>
        {notice && <p className="notice" role="alert">{notice}</p>}
        <div className="deck">
          {active ? <>
            <article className="restaurant-card" key={active.restaurant_id}>
              <div className="hero" onPointerDown={event => { if (!event.target.closest('button')) gesture.current = { x: event.clientX, y: event.clientY }; }} onPointerCancel={() => { gesture.current = null; }} onPointerLeave={() => { gesture.current = null; }} onPointerUp={event => {
                if (!gesture.current) return;
                const { x, y } = gesture.current;
                gesture.current = null;
                const delta = event.clientX - x;
                if (Math.abs(delta) > 55 && Math.abs(delta) > Math.abs(event.clientY - y)) swipe(delta > 0 ? 'liked' : 'disliked');
              }}>
                <Photo restaurant={active} draggable={false} fetchPriority="high"/>
                {active.sponsored && <span className="featured"><Sparkles size={14}/> Sponsored</span>}
                <button className={'image-save ' + (saved.includes(active.restaurant_id) ? 'marked' : '')} aria-pressed={saved.includes(active.restaurant_id)} aria-label={saved.includes(active.restaurant_id) ? 'Remove from saved' : 'Save restaurant'} disabled={busy} onClick={() => toggleSaved(active.restaurant_id)}><Bookmark size={21}/></button>
              </div>
              <div className="card-body">
                <div className="tags">{active.cuisine && <span>{active.cuisine}</span>}{active.price_range && <span>{active.price_range}</span>}</div>
                <h2>{active.name}</h2>
                <ClosureBanner restaurant={active}/>
                {active.location && <div className="address"><MapPin size={15}/>{active.location}</div>}
                {active.description && <p>{active.description}</p>}
                <button className="detail-link" onClick={() => setModal({ type: 'details', restaurant: active })}>View restaurant <ArrowRight size={17}/></button>
              </div>
            </article>
            <div className="choices">{choices.map(([Icon, value]) => <button className={value} key={value} disabled={busy || (!demo && limitReached)} onClick={() => swipe(value)}><span><Icon size={24}/></span>{swipeLabels[value]}</button>)}</div>
            {!demo && session?.role === 'customer' && (limitReached || priorityCards.length > 0) && <button className="outline" onClick={() => { setDismissed(old => [...old, active.restaurant_id]); setHeld(null); }}>Next card (no swipe)</button>}
            <div className="deck-meta">{remaining !== undefined && <span>{demo ? `${remaining} sample spots left` : `${remaining} swipes left today`}</span>}<span className="keyboard"><ArrowLeft size={12}/> <ArrowRight size={12}/> Swipe or use arrow keys</span></div>
          </> : <div className="empty">
            <Compass size={34}/>
            {isLoading ? <h2>Finding restaurants…</h2> : limitReached ? <>
              <h2>0 of {accountData.quota.limit} swipes left today</h2>
              <p>Resets at midnight Halifax time.</p>
            </> : hasFilters ? <>
              <h2>No recommendations match your filters.</h2>
              <p>Try a different cuisine or price range.</p>
              <button className="outline" onClick={() => { setCuisine(''); setPrice(''); }}>Clear filters</button>
            </> : <>
              <h2>You’re all caught up</h2>
              <p>{demo ? 'Replay the sample deck to discover these spots again.' : 'Check back for more recommendations.'}</p>
              {demo && <button className="primary" onClick={resetDemo}>Replay demo</button>}
            </>}
          </div>}
        </div>
      </> : section === 'Owner dashboard' && session?.role === 'owner' ? <Owner token={token} onExpired={() => { signOut(); setModal({ type: 'account' }); }}/> : <>
        <div className="heading"><h1>{section === 'Saved' ? 'Saved spots' : 'Your activity'}<em>.</em></h1>
          <p>{section === 'Saved' ? 'Keep track of restaurants you want to revisit.' : 'See the choices you’ve made while discovering restaurants.'}</p></div>
        {notice && <p className="notice" role="alert">{notice}</p>}
        {section === "Activity" && !demo && session?.role === "customer" && <Achievements token={token} revision={reload}/>}
        {!(section === 'Saved' ? saved : swipes).length ? <div className="empty">{section === 'Saved' ? <Bookmark size={32}/> : <History size={32}/>}<h2>{isLoading ? 'Loading…' : section === 'Saved' ? 'No saved restaurants yet' : 'No activity yet'}</h2>
          {!isLoading && <button className="primary" onClick={() => go('Discover')}>Explore restaurants</button>}</div> :
          <ul className="listing">{(section === 'Saved' ? saved.map(restaurant_id => ({ restaurant_id })) : swipes).map(item => {
            const restaurant = byId.get(item.restaurant_id);
            if (!restaurant) return <li key={item.restaurant_id}>Restaurant #{item.restaurant_id}</li>;
            return <li key={item.restaurant_id}><Photo restaurant={restaurant}/><div><h2>{restaurant.name}</h2><ClosureBanner restaurant={restaurant}/><p>{[restaurant.cuisine, restaurant.location].filter(Boolean).join(' · ')}</p>
              <button className="detail-link" onClick={() => setModal({ type: 'details', restaurant })}>View restaurant <ArrowRight size={15}/></button></div>
              {item.swipe_type ? <span className="status-pill">{swipeLabels[item.swipe_type]}</span> : <button className="outline" onClick={() => toggleSaved(item.restaurant_id)} disabled={busy}>Remove</button>}</li>;
          })}</ul>}
      </>}
    </main>

    <footer><div><span>© {new Date().getFullYear()} Dishr</span>{demo && <span>Demo data{offline && ' · API unavailable'}</span>}
      {demo && <button onClick={() => { setDemo(false); setOffline(false); setCatalogRevision(value => value + 1); setReload(value => value + 1); }}>Connect to API</button>}
      {!demo && !token && <button onClick={() => { setDemo(true); go('Discover'); }}>Try demo</button>}
      <button onClick={() => session?.role === 'owner' ? go('Owner dashboard') : setModal({ type: 'account', owner: true })}><Store size={15}/> Restaurant owners</button>
    </div></footer>

    {modal && <Modal key={modal.type + (modal.restaurant?.restaurant_id || '')} onClose={() => setModal(null)}>
      {modal.type === 'account' ? <Account disabled={busy} profile={profile} session={session} owner={modal.owner} reason={modal.reason} onLogin={signIn} onLogout={signOut} onDashboard={() => { go('Owner dashboard'); setModal(null); }}/> :
        modal.type === "add" ? <AddRestaurant token={token} onAdded={(restaurant) => { if (active) setHeld(active.restaurant_id); setPriority(old => [restaurant.restaurant_id, ...old.filter(id => id !== restaurant.restaurant_id)]); setCatalog(old => [...(old || []).filter(r => r.restaurant_id !== restaurant.restaurant_id), restaurant]); setModal(null); setCatalogRevision(v => v + 1); setReload(v => v + 1); setNotice("Restaurant added successfully."); }}/> :
        <Details onChanged={() => { setCatalogRevision(v => v + 1); setReload(v => v + 1); }} restaurant={modal.restaurant} demo={demo} token={session?.role === 'customer' ? token : null} userId={profile?.user_id} onSignIn={() => setModal({ type: 'account' })}/>}
    </Modal>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
