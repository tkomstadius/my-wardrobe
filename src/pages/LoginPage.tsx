import { useState } from 'react';
import { Button, cx, Field, ui } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const { sendOtp, verifyOtp } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      setMessage({ type: 'error', text: 'Please enter your email address.' });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    const { error } = await sendOtp(email.trim());

    if (error) {
      setMessage({ type: 'error', text: error });
    } else {
      setMessage({ type: 'success', text: 'Check your email for the login code!' });
      setStep('code');
    }

    setIsSubmitting(false);
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!code.trim()) {
      setMessage({ type: 'error', text: 'Please enter the code from your email.' });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    const { error } = await verifyOtp(email.trim(), code.trim());

    if (error) {
      setMessage({ type: 'error', text: error });
    }

    setIsSubmitting(false);
  };

  const handleBackToEmail = () => {
    setStep('email');
    setCode('');
    setMessage(null);
  };

  return (
    <div className={ui.centered}>
      <div className={cx(ui.page, ui.narrow)}>
        <span className={cx(ui.sticker, ui.start)}>Hey there!</span>
        <h1>My Wardrobe</h1>

        {step === 'email' ? (
          <form onSubmit={handleSendCode} className={ui.page}>
            <p className={ui.muted}>Sign in to get to your clothes.</p>
            <Field label="Email">
              <input
                className={ui.input}
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>
            {message?.type === 'error' && (
              <p className={ui.error} role="alert">
                {message.text}
              </p>
            )}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Sending…' : 'Send login code'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className={ui.page}>
            <p className={ui.muted}>
              Enter the code we sent to <strong>{email}</strong>
            </p>
            <Field label="Code">
              <input
                className={ui.input}
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </Field>
            {message?.type === 'error' && (
              <p className={ui.error} role="alert">
                {message.text}
              </p>
            )}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Verifying…' : 'Verify code'}
            </Button>
            <Button variant="ghost" onClick={handleBackToEmail}>
              Use a different email
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
