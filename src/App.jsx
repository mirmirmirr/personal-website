import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { useEffect } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

import Home from "./pages/Home.jsx";
import Portfolio from "./pages/Portfolio.jsx";
import Projects from "./pages/Projects.jsx";
import About from "./pages/About.jsx";
import BottomBar from "./components/toolbar/BottomBar.jsx";
import TopBar from "./components/toolbar/TopBar.jsx";
import Rulers from "./components/Rulers.jsx";
import Overview from "./components/overview/Overview.jsx";
import { rulers, useRulers } from "./components/rulersSetting.js";

function AppLayout() {
  const location = useLocation();
  const isPortfolioPage = location.pathname.startsWith("/portfolio");
  const showRulers = useRulers();
  useRulersShortcut();

  useEffect(() => {
    if (isPortfolioPage) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isPortfolioPage]);

  const routes = (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/portfolio" element={<Portfolio />} />
      <Route path="/projects" element={<Projects />} />
      <Route path="/about" element={<About />} />
    </Routes>
  );

  // The creative page is its own pannable canvas, so it has no overview
  // zoom; its rulers follow the canvas instead of the page.
  if (isPortfolioPage) {
    return (
      <div className="mb-32 w-full">
        {showRulers && <Rulers />}
        {routes}
      </div>
    );
  }

  return (
    <div className="mb-32 flex justify-center p-8">
      {showRulers && <Rulers />}
      <Overview key={location.pathname} className="w-[80vw] max-w-[1200px]">
        <div data-ruler-origin>{routes}</div>
      </Overview>
    </div>
  );
}

// Shift+R shows or hides the rulers, as in Figma.
function useRulersShortcut() {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code !== "KeyR") return;
      const el = e.target;
      if (
        el instanceof HTMLElement &&
        (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
      )
        return;
      e.preventDefault();
      rulers.toggle();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <AppLayout />
      <TopBar />
      <BottomBar />
      <Analytics />
      <SpeedInsights />
    </Router>
  );
}

export default App;
