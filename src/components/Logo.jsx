import logo from '../assets/logo.webp'

// The client's own logo, cropped from the design he sent. The artwork is
// white-and-glow on transparency, so on the light theme it sits on a dark
// plate (see .logo-plate in index.css) instead of disappearing.
export default function Logo({ className = '', alt = 'CAR POINT — Automotive Store' }) {
  return (
    <span className="logo-plate">
      <img src={logo} alt={alt} width="448" height="279" decoding="async" className={className} />
    </span>
  )
}
