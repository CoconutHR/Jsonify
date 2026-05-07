import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { HashRouter, Routes, Route } from "react-router-dom";
import { navItems } from "./nav-items";

const App = () => (
  <TooltipProvider>
    <Toaster />
    <HashRouter>
      <Routes>
        {navItems.map(({ to, page }) => (
          <Route key={to} path={to} element={page} />
        ))}
      </Routes>
    </HashRouter>
  </TooltipProvider>
);

export default App;
