import { useLocation } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";

function Layout({ children }) {
  const location = useLocation();

  const hideLayout =
    location.pathname === "/login" ||
    location.pathname === "/register";

  return (
    <div className="site-layout">
      {!hideLayout && <Header />}

      <main className="site-main">
        {children}
      </main>

      {!hideLayout && <Footer />}
    </div>
  );
}

export default Layout;