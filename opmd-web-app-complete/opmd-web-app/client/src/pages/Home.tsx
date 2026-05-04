import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { Activity, CheckCircle2, Lock, Zap } from "lucide-react";

const OPMD_CATEGORIES = [
  {
    name: "Oral Leukoplakia",
    description: "White patches or plaques that cannot be scraped off and cannot be characterized clinically or pathologically as any other disease.",
    icon: "🔍",
  },
  {
    name: "Oral Submucous Fibrosis (OSMF)",
    description: "A chronic condition characterized by progressive fibrosis of the oral mucosa, often associated with areca nut chewing.",
    icon: "📋",
  },
  {
    name: "Oral Lichen Planus",
    description: "An autoimmune condition presenting as white reticular patterns, erosions, or atrophic lesions in the oral cavity.",
    icon: "🔗",
  },
  {
    name: "Erythroplakia",
    description: "Red patches or plaques that cannot be scraped off and cannot be characterized clinically or pathologically as any other disease.",
    icon: "🔴",
  },
  {
    name: "Actinic Cheilitis Chronic",
    description: "A precancerous condition of the lip caused by chronic sun exposure, characterized by atrophy, erosion, and color changes.",
    icon: "☀️",
  },
  {
    name: "Hyperplastic Candidiasis Planus",
    description: "A chronic fungal infection presenting as white patches, often associated with oral candidiasis and potential malignant transformation.",
    icon: "🦠",
  },
];

const FEATURES = [
  {
    icon: Zap,
    title: "AI-Powered Analysis",
    description: "Advanced vision model analyzes clinical images instantly for accurate OPMD identification.",
  },
  {
    icon: Lock,
    title: "Secure & Private",
    description: "Your medical data is encrypted and stored securely with full HIPAA compliance.",
  },
  {
    icon: CheckCircle2,
    title: "Clinically Validated",
    description: "Built with medical professionals to ensure accuracy and reliability.",
  },
  {
    icon: Activity,
    title: "Prediction History",
    description: "Track and review all your past predictions in one organized dashboard.",
  },
];

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate("/upload");
    } else {
      window.location.href = getLoginUrl("/upload");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-accent flex items-center justify-center text-accent-foreground font-bold">
              O
            </div>
            <span className="font-serif text-xl font-semibold text-foreground">OPMD AI</span>
          </div>
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-muted-foreground">Welcome, {user?.name}</span>
                <Button onClick={() => navigate("/history")} variant="outline" size="sm">
                  History
                </Button>
                <Button onClick={() => navigate("/upload")} size="sm">
                  Upload Image
                </Button>
              </>
            ) : (
              <Button onClick={handleGetStarted} size="sm">
                Sign In
              </Button>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="container">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center rounded-full border border-accent/20 bg-accent/5 px-4 py-2">
              <span className="text-sm font-medium text-accent">Clinical AI Tool</span>
            </div>
            <h1 className="mb-6 text-5xl md:text-6xl font-bold tracking-tight text-foreground">
              AI-Assisted Identification of Oral Potentially Malignant Disorders
            </h1>
            <p className="mb-8 text-xl text-muted-foreground leading-relaxed">
              Leverage advanced AI vision technology to accurately identify and classify oral lesions. Upload clinical images to receive instant, evidence-based analysis with confidence scores across six OPMD categories.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button onClick={handleGetStarted} size="lg" className="text-base">
                Get Started
              </Button>
            <Button onClick={() => {
              const el = document.getElementById("categories");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }} variant="outline" size="lg" className="text-base">
              Learn More
            </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Why Choose OPMD AI?</h2>
            <p className="text-lg text-muted-foreground">
              Designed for clinical professionals who demand accuracy, security, and ease of use.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="clinical-card">
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      <Icon className="h-8 w-8 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                      <p className="text-muted-foreground">{feature.description}</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* OPMD Categories Section */}
      <section id="categories" className="py-16 md:py-24 bg-muted/30">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Supported OPMD Categories</h2>
            <p className="text-lg text-muted-foreground">
              Our AI model is trained to identify and classify six distinct oral potentially malignant disorders with high accuracy.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {OPMD_CATEGORIES.map((category, index) => (
              <Card key={index} className="clinical-card">
                <div className="mb-4 text-4xl">{category.icon}</div>
                <h3 className="font-semibold text-foreground mb-3 text-lg">{category.name}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{category.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-accent/5 border-t border-border">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">Ready to Get Started?</h2>
            <p className="text-lg text-muted-foreground mb-8">
              Upload a clinical oral image now to receive an instant AI-powered analysis with detailed confidence scores and clinical insights.
            </p>
            <Button onClick={handleGetStarted} size="lg" className="text-base">
              Upload Your First Image
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/50 py-8">
        <div className="container">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-sm text-muted-foreground">
              © 2026 OPMD AI. Clinical-grade AI for oral health professionals.
            </div>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
              <a href="#" className="hover:text-foreground transition-colors">Terms</a>
              <a href="#" className="hover:text-foreground transition-colors">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
