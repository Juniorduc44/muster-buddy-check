
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from ".//pages/Index";
import NotFound from ".//pages/NotFound";
import { AttendancePage } from ".//pages/AttendancePage";
import { ResultsPage } from ".//pages/ResultsPage";
import { QRCodePage } from ".//pages/QRCodePage";
import { EditSheetPage } from ".//pages/EditSheetPage";
import { lazy, Suspense } from "react";

const IdEnrollmentPage = lazy(() => import(".//plugins/id/IdEnrollmentPage"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={
          <Index />
        } />
        <Route path="/attend/:sheetId" element={
          <AttendancePage />
        } />
        <Route path="/results/:sheetId" element={
          <ResultsPage />
        } />
        <Route path="/qr/:sheetId" element={
          <QRCodePage />
        } />
        <Route path="/edit/:sheetId" element={
          <EditSheetPage />
        } />
        <Route path="/id" element={
          <IdEnrollmentPage />
        } />
        <Route path="*" element={
          <NotFound />
        } />
      </Routes>
    </Suspense>
  </QueryClientProvider>
);

export default App;
