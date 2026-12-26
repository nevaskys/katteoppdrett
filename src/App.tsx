import { RetainedKittenDialog } from '@/components/kittens/RetainedKittenDialog';
import { FosterGate } from '@/components/FosterGate';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Auth from "./pages/Auth";
import Home from "./pages/Home";
import CatsList from "./pages/CatsList";
import CatDetail from "./pages/CatDetail";
import CatForm from "./pages/CatForm";
import LittersList from "./pages/LittersList";
import LitterDetail from "./pages/LitterDetail";
import LitterForm from "./pages/LitterForm";
import LitterKittens from "./pages/LitterKittens";
import BirthMode from './pages/BirthMode';

import LitterStats from "./pages/LitterStats";
import InsurancePage from './pages/InsurancePage';
import EconomyPage from "./pages/EconomyPage";
import TasksPage from "./pages/TasksPage";
import TestMating from "./pages/TestMating";
import ColorCalculator from "./pages/ColorCalculator";
import JudgingResultsList from "./pages/JudgingResultsList";
import JudgingResultDetail from "./pages/JudgingResultDetail";
import JudgingResultForm from "./pages/JudgingResultForm";
import IdeasPage from "./pages/IdeasPage";
import SuggestionsPage from "./pages/SuggestionsPage";
import SettingsPage from "./pages/SettingsPage";
import PrivacyPage from "./pages/PrivacyPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <RetainedKittenDialog />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/personvern" element={<PrivacyPage />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Layout>
                  <FosterGate>
                  <Routes>
                    <Route path="/cats" element={<CatsList />} />
                    <Route path="/cats/new" element={<CatForm />} />
                    <Route path="/cats/:id" element={<CatDetail />} />
                    <Route path="/cats/:id/edit" element={<CatForm />} />
                    <Route path="/litters" element={<LittersList />} />
                    <Route path="/litters/stats" element={<LitterStats />} />
                    <Route path="/litters/new" element={<LitterForm />} />
                    <Route path="/litters/:id" element={<LitterDetail />} />
                    <Route path="/litters/:id/edit" element={<LitterForm />} />
                    <Route path="/litters/:id/kittens" element={<LitterKittens />} />
                    <Route path="/litters/:id/birth" element={<BirthMode />} />
                    <Route path="/economy" element={<EconomyPage />} />
                    <Route path="/insurance" element={<InsurancePage />} />
                    <Route path="/tasks" element={<TasksPage />} />
                    <Route path="/tasks/new" element={<TasksPage />} />
                    <Route path="/test-mating" element={<TestMating />} />
                    <Route path="/test-mating/colors" element={<ColorCalculator />} />
                    <Route path="/judging-results" element={<JudgingResultsList />} />
                    <Route path="/judging-results/new" element={<JudgingResultForm />} />
                    <Route path="/judging-results/:id" element={<JudgingResultDetail />} />
                    <Route path="/judging-results/:id/edit" element={<JudgingResultForm />} />
                    <Route path="/ideas" element={<IdeasPage />} />
                    <Route path="/suggestions" element={<SuggestionsPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  </FosterGate>
                </Layout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
