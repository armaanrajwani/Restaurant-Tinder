import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Star, Store, X } from 'lucide-react';
import { api } from './api';

export function Modal({ children, onClose }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }} aria-labelledby="dialog-title">
    <div className="modal-panel"><button className="close" onClick={onClose} aria-label="Close dialog"><X size={21}/></button>{children}</div>
  </dialog>;
}

export function Account({ disabled, profile, session, owner, reason, onLogin, onLogout, onDashboard }) {
  const [mode, setMode] = useState(owner ? 'owner' : 'login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const duplicateEmail = mode === 'register' && error === 'Email already registered';
  const title = { owner: 'Owner sign-in', login: 'Sign in', register: 'Create your account' }[mode];
  const description = {
    owner: 'Sign in with your restaurant owner account to manage your listings.',
    login: reason === 'save' ? 'Sign in to save this restaurant.' : 'Save restaurants and keep track of your picks.',
    register: 'Save places you want to try and get recommendations based on what you like.',
  }[mode];

  async function submit(event) {
    event.preventDefault();
    const { username, email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      if (mode === 'register') await api('/auth/register', { method: 'POST', body: { username, email, password } });
      const result = await api(mode === 'owner' ? '/owners/login' : '/auth/login', { method: 'POST', body: { email, password } });
      onLogin({ token: result.access_token, role: mode === 'owner' ? 'owner' : 'customer' });
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }

  if (session && mode !== 'owner') return <><h2 id="dialog-title">Your account</h2><p>{profile?.username}</p><p>{profile?.email}</p><div className="form-actions">
    {session.role === 'owner' && <button className="primary" onClick={onDashboard}>Owner dashboard</button>}
    <button className="outline" disabled={disabled} onClick={onLogout}>Sign out</button>
  </div></>;

  return <><h2 id="dialog-title">{title}</h2>
    <p>{description}</p>
    <form onSubmit={submit}>
      {mode === 'register' && <label>Name<input name="username" autoComplete="name" required maxLength={100}/></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required/></label>
      <label>Password<input name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 8 : undefined} required/></label>
      {error && <p className="notice" role="alert">
        {duplicateEmail ? <>This email already has a Dishr account.{' '}
          <button type="button" className="detail-link" onClick={() => { setError(''); setMode('login'); }}>Sign in</button>{' '}
          to see your saved restaurants.</> : error}
      </p>}
      <button className="primary" disabled={busy} style={{ justifySelf: 'stretch' }}>
        {busy ? 'Please wait…' : mode === 'register' ? 'Create account' : title}
      </button>
    </form>
    <div className="form-actions" style={{ justifyContent: 'center', textAlign: 'center' }}>
      {mode !== 'login' && !duplicateEmail && (
        <button className="detail-link" disabled={busy} onClick={() => { setError(''); setMode('login'); }}>
          {mode === 'register' ? 'Already have an account? Sign in' : session ? 'Back to your account' : 'Customer sign-in'}
        </button>
      )}
      {mode === 'login' && <button className="detail-link" disabled={busy} onClick={() => { setError(''); setMode('register'); }}>Create account</button>}
    </div>
  </>;
}

export function Details({ restaurant, demo, token, userId, onSignIn }) {
  const id = restaurant.restaurant_id;
  const [reviews, setReviews] = useState(null);
  const [rating, setRating] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    const path = `/reviews/restaurant/${id}`;
    Promise.all([api(path, { signal: controller.signal }), api(path + '/rating', { signal: controller.signal })])
      .then(([items, summary]) => { setReviews(items); setRating(summary); })
      .catch(problem => { if (!controller.signal.aborted) setError(problem.message); });
    return () => controller.abort();
  }, [demo, id, revision]);

  async function write(method, form) {
    setBusy(true);
    setError('');
    try {
      await api(method === 'POST' ? '/reviews/' : `/reviews/${editing}`, { token, method, body: form && {
        ...(method === 'POST' ? { restaurant_id: id } : {}),
        rating: Number(form.get('rating')), comment: form.get('comment').trim() || null,
      } });
      setEditing(null);
      setRevision(value => value + 1);
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }

  const current = reviews?.find(item => item.review_id === editing);
  return <><div className="tags">{[restaurant.cuisine, restaurant.price_range].filter(Boolean).map(tag => <span key={tag}>{tag}</span>)}</div>
    <h2 id="dialog-title">{restaurant.name}</h2>
    {restaurant.location && <p className="address"><MapPin size={16}/>{restaurant.location}</p>}
    <p>{restaurant.description}</p>
    {!demo && <><h3>Reviews</h3>
      {rating && <p className="address"><Star size={16}/>{rating.average_rating === null ? 'No ratings yet' : `${Number(rating.average_rating).toFixed(1)} / 5 · ${rating.total_reviews} reviews`}</p>}
      {error && <p className="notice" role="alert">{error}</p>}
      {!reviews && !error && <p>Loading reviews…</p>}
      {reviews?.length > 0 && <ul className="reviews">{reviews.map(item => <li key={item.review_id}><strong>{item.rating} / 5</strong>
        {item.comment && <p>{item.comment}</p>}
        {token && item.user_id === userId && <button type="button" className="detail-link" disabled={busy} onClick={() => setEditing(item.review_id)}>Edit review</button>}</li>)}</ul>}
      {token ? <form key={editing || `new-${revision}`} onSubmit={event => { event.preventDefault(); write(editing ? 'PUT' : 'POST', new FormData(event.currentTarget)); }}>
        <label>Rating<select name="rating" defaultValue={current?.rating || 5}>{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} / 5</option>)}</select></label>
        <label>Comment<textarea name="comment" defaultValue={current?.comment || ''}/></label>
        <div className="form-actions"><button className="primary" disabled={busy}>{editing ? 'Save changes' : 'Post review'}</button>
          {editing && <><button type="button" className="outline" disabled={busy} onClick={() => setEditing(null)}>Cancel</button><button type="button" className="outline" disabled={busy} onClick={() => write('DELETE')}>Delete review</button></>}</div>
      </form> : <button className="outline" onClick={onSignIn}>Sign in to write a review</button>}
    </>}
  </>;
}

export function Owner({ token, onExpired }) {
  const [restaurants, setRestaurants] = useState(null);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const expired = useRef(onExpired);
  expired.current = onExpired;
  useEffect(() => {
    const controller = new AbortController();
    api('/owners/restaurants', { token, signal: controller.signal }).then(setRestaurants).catch(error => {
      if (controller.signal.aborted) return;
      if (error.status === 401) expired.current();
      else setNotice(error.message);
    });
    return () => controller.abort();
  }, [token]);

  async function submit(action, restaurant, form) {
    setBusy(true);
    setNotice('');
    try {
      if (action === 'promote') {
        const result = await api(`/promotions/test-purchase/${restaurant.restaurant_id}`, { token, method: 'POST' });
        const end = new Date(result.ends_at_utc + 'Z');
        setNotice(`Test promotion active until ${end.toLocaleDateString()}.`);
      } else {
        const fields = Object.fromEntries(form);
        const body = { ...fields, description: fields.description || null, image_url: fields.image_url || null };
        const updated = await api(`/owners/restaurants/${restaurant.restaurant_id}`, { token, method: 'PATCH', body });
        setRestaurants(items => items.map(item => item.restaurant_id === updated.restaurant_id ? updated : item));
        setEditing(null);
        setNotice('Listing updated.');
      }
    } catch (error) {
      if (error.status === 401) expired.current();
      else setNotice(error.message);
    } finally { setBusy(false); }
  }

  return <><div className="heading"><h1>Owner dashboard<em>.</em></h1><p>Manage your restaurant listings and test promotions.</p></div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {!restaurants && !notice && <div className="empty">Loading restaurants…</div>}
    {restaurants?.length === 0 && <div className="empty"><Store size={32}/><h2>No assigned restaurants</h2></div>}
    {restaurants?.map(restaurant => <section className="owner-card" key={restaurant.restaurant_id}><h2>{restaurant.name}</h2>
      {editing === restaurant.restaurant_id ? <form onSubmit={event => { event.preventDefault(); submit('edit', restaurant, new FormData(event.currentTarget)); }}>
        <label>Name<input name="name" defaultValue={restaurant.name} required maxLength={150}/></label>
        <label>Cuisine<input name="cuisine" defaultValue={restaurant.cuisine} required maxLength={100}/></label>
        <label>Price<select name="price_range" defaultValue={restaurant.price_range || '$$'}>{['$', '$$', '$$$', '$$$$'].map(price => <option key={price}>{price}</option>)}</select></label>
        <label>Location<input name="location" defaultValue={restaurant.location} required maxLength={255}/></label>
        <label>Description<textarea name="description" defaultValue={restaurant.description || ''}/></label>
        <label>Image URL<input name="image_url" type="url" defaultValue={restaurant.image_url || ''} maxLength={500}/></label>
        <div className="form-actions"><button className="primary" disabled={busy}>Save listing</button><button className="outline" type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button></div>
      </form> : <div className="form-actions"><button className="outline" disabled={busy} onClick={() => setEditing(restaurant.restaurant_id)}>Edit listing</button>
        <button className="outline" disabled={busy} onClick={() => submit('promote', restaurant)}>Activate test promotion</button></div>}
    </section>)}
  </>;
}
