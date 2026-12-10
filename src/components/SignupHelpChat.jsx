import { useId, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import './SignupHelpChat.css';

const accountHelp = [
  { question: 'May error sa username o password', answer: 'Gumamit ng username na 3–32 characters. Puwede ang letters, numbers, at underscore. Ang password ay dapat 10–128 characters.' },
  { question: 'Nagamit na ang username o email', answer: 'Kung username lang ang nagamit na, pumili ng iba. Kung may account ka na sa email na ito, mag-log in o mag-reset ng password.', accountLinks: true },
  { question: 'Ayaw magsend ng verification code', answer: 'Tiyaking tama ang email address at may internet connection. Kung nasa “Verify your email” ka na, tingnan ang Inbox at Spam. Kung may server error pa rin, subukan ulit mamaya.' },
];

const verificationHelp = [
  { question: 'Wala akong natanggap na code', answer: 'Tingnan ang Inbox at Spam o Junk. Kung wala pa rin, pindutin ang “Resend code” kapag tapos na ang countdown. Gamitin ang pinakabagong email.' },
  { question: 'Mali o expired ang code', answer: 'Ilagay ang 6 na digit mula sa pinakabagong email. Kung expired na ang code, pindutin ang “Resend code” kapag available na ito.' },
  { question: 'Mali ang email na nailagay ko', answer: 'Pindutin ang “Change signup details”, itama ang email, at humingi ng bagong verification code.' },
];

export default function SignupHelpChat({ verifying = false }) {
  const id = useId();
  const [topic, setTopic] = useState(null);
  const topics = verifying ? verificationHelp : accountHelp;

  return (
    <details className="signup-help">
      <summary><MessageCircle size={18} aria-hidden="true"/> Hirap mag-sign up?</summary>
      <section className="signup-help-panel" aria-labelledby={id}>
        <h3 id={id}>Signup Assistant</h3>
        <p>Magandang araw! Piliin kung saan ka nahihirapan.</p>
        <div className="signup-help-topics" role="group" aria-label="Mga tanong tungkol sa sign-up">
          {topics.map(item => (
            <button key={item.question} type="button" aria-pressed={topic === item} onClick={() => setTopic(item)}>
              {item.question}
            </button>
          ))}
        </div>
        <div role="status" aria-atomic="true">
          {topic && (
            <div className="signup-help-reply">
              <strong>Signup Assistant</strong>
              <p>{topic.answer}</p>
            </div>
          )}
        </div>
        {topic?.accountLinks && (
          <div className="signup-help-links">
            <Link to="/login">Log in</Link>
            <Link to="/forgot-password">Reset password</Link>
          </div>
        )}
      </section>
    </details>
  );
}
