import './NewsLetter.css';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useState } from 'react';
import axios from 'axios';
import { trackEvent } from '../../utils/analytics';

const NewsLetter = () => {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);

  const handleSubscribe = async () => {
    if (email.trim() === '') {
      toast.error('Please enter a valid email!');
      return;
    }
    if (!consent) {
      toast.warn('Please confirm consent to receive email updates.');
      return;
    }

    try {
      await axios.post(`${import.meta.env.VITE_API_BACKEND_URL}/subscribe`, { email });
      trackEvent('newsletter_subscribed');
      toast.success('Subscribed to Wink & Wear newsletter!');
      setEmail('');
      setConsent(false);
    } catch (error) {
      toast.error('Subscription failed. Please try again later.');
      console.error(error);
    }
  };

  return (
    <>
      <div className='newsletter'>
        <h2>Get Exclusive Offers on your Email</h2>
        <p>Subscribe to our Newsletter and Stay Updated</p>
        <form
          className="newsletter-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubscribe();
          }}
        >
          <input
            type="email"
            placeholder='Your Email Id'
            aria-label="Email address for newsletter"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button type="submit">Subscribe</button>
        </form>
        <label className="newsletter-consent" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginTop: '12px', fontSize: '0.85rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            required
          />
          <span>I agree to receive promotional and collection emails from Wink &amp; Wear.</span>
        </label>
      </div>

      <ToastContainer position="top-center" autoClose={3000} />
    </>
  );
};

export default NewsLetter;