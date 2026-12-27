import logo from '../assets/logo.webp'

// The client's own logo, cropped from the design he sent.
export default function Logo({ className = '', alt = 'CAR POINT — Automotive Store' }) {
  return <img src={logo} alt={alt} className={className} />
}
