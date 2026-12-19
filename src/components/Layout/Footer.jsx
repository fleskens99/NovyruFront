import "../../Styling/Footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <h2 className="footer-logo">
        Novyru<span>.</span>
      </h2>

      <p className="footer-tagline">
        The home cook’s companion.
      </p>

      <div className="footer-divider" />

      <p className="footer-credit">
        Designed & developed by a{" "}
        <strong>Fontys student.</strong>
      </p>

      <p className="footer-copyright">
        © {new Date().getFullYear()} Novyru · Educational project
      </p>
    </footer>
  );
}