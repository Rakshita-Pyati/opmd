import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { AlertCircle, ArrowLeft, Calendar, Loader2, Zap } from "lucide-react";
import { getOPMDDescription } from "@shared/opmd-descriptions";

export default function History() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { data: predictions, isLoading, error } = trpc.predictions.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="clinical-card max-w-md">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">Authentication Required</h2>
            <p className="text-muted-foreground mb-6">Please sign in to view your prediction history.</p>
            <Button onClick={() => window.location.href = getLoginUrl("/history")} className="w-full">
              Sign In
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="clinical-card text-center py-12">
          <Loader2 className="h-12 w-12 text-accent mx-auto mb-4 animate-spin" />
          <h3 className="text-lg font-semibold text-foreground">Loading predictions...</h3>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="clinical-card max-w-md">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">Error Loading History</h2>
            <p className="text-muted-foreground mb-6">{error.message}</p>
            <Button onClick={() => navigate("/upload")} className="w-full">
              Try Again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container max-w-4xl">
        <div className="flex items-center gap-4 mb-8">
          <Button onClick={() => navigate("/upload")} variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-4xl font-bold text-foreground">Prediction History</h1>
            <p className="text-lg text-muted-foreground">Review your past OPMD analyses</p>
          </div>
        </div>

        {!predictions || predictions.length === 0 ? (
          <Card className="clinical-card text-center py-12">
            <Zap className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No predictions yet</h3>
            <p className="text-muted-foreground mb-6">Upload your first clinical image to get started</p>
            <Button onClick={() => navigate("/upload")}>Upload Image</Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {predictions.map((prediction, index) => {
              const desc = getOPMDDescription(prediction.predictedClass);
              const confidence = parseFloat(prediction.confidence);
              
              return (
                <Card key={prediction.id} className="clinical-card overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
                  <div className="aspect-video bg-muted overflow-hidden mb-4 flex items-center justify-center">
                    <div className="text-center text-muted-foreground">
                      <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                      <p className="text-xs">Image stored</p>
                      <p className="text-xs font-mono text-xs mt-1">{prediction.imageKey}</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Classification</p>
                      <h3 className="font-semibold text-foreground text-sm">{prediction.predictedClass}</h3>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Confidence</p>
                      <div className="flex items-end gap-2">
                        <div className="flex-1 bg-muted rounded-full h-2">
                          <div
                            className="bg-accent h-2 rounded-full"
                            style={{ width: `${confidence * 100}%` }}
                          />
                        </div>
                        <span className="text-sm font-semibold text-accent">
                          {(confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                    {desc && (
                      <div className="pt-2 border-t border-border">
                        <p className="text-xs text-muted-foreground line-clamp-2">{desc.description}</p>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t border-border">
                      <Calendar className="h-4 w-4" />
                      {new Date(prediction.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
