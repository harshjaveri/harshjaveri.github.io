import { profile } from '../content'
import { Logo } from './Logo'
import './Footer.css'

export const Footer = () => (
  <footer className="footer wrap">
    <p className="footer-mark"><Logo /><span className="sr">{profile.name}</span>© {new Date().getFullYear()}</p>
    <a className="link" href="#top" onClick={e => { e.preventDefault(); scrollTo({ top: 0 }) }}>Back to top</a>
  </footer>
)
