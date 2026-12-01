// Jamhoor has closed: every route renders the closure page.
// The previous pages are kept in src/pages; revert this commit to restore the full app.
import { BrowserRouter, Route, Routes } from "react-router-dom";
import ClosedPage from "./pages/ClosedPage";

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="*" element={<ClosedPage />} />
    </Routes>
  </BrowserRouter>
);

export default App;
