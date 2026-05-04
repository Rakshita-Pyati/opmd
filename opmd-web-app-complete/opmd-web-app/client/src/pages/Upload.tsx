import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useState, useRef } from "react";
import { Upload as UploadIcon, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { getOPMDDescription } from "@shared/opmd-descriptions";
import { toast } from "sonner";

type UploadState = "idle" | "uploading" | "analyzing" | "success" | "error";

export default function Upload() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [state, setState] = useState<UploadState>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);

  const analyzeMutation = trpc.predictions.analyze.useMutation({
    onSuccess: (data) => {
      setState("success");
      setResult(data);
      toast.success("Analysis complete!");
    },
    onError: (error) => {
      setState("error");
      const errorMsg = error.message || "Analysis failed";
      setError(errorMsg);
      toast.error(errorMsg);
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="clinical-card max-w-md">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">Authentication Required</h2>
            <p className="text-muted-foreground mb-6">Please sign in to upload and analyze clinical images.</p>
            <Button onClick={() => window.location.href = getLoginUrl("/upload")} className="w-full">
              Sign In
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    dragRef.current?.classList.add("border-accent", "bg-accent/5");
  };

  const handleDragLeave = () => {
    dragRef.current?.classList.remove("border-accent", "bg-accent/5");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragRef.current?.classList.remove("border-accent", "bg-accent/5");
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFile = (selectedFile: File) => {
    const validTypes = ["image/jpeg", "image/png"];
    if (!validTypes.includes(selectedFile.type)) {
      setError("Please upload a JPG, JPEG, or PNG image.");
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("File size must be less than 10MB.");
      return;
    }
    setFile(selectedFile);
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleAnalyze = async () => {
    if (!file || !preview) return;
    
    setState("uploading");
    try {
      // For now, use the preview data URL
      // In production, this would upload to storage via backend endpoint
      const imageKey = `predictions/${Date.now()}-${file.name}`;
      
      setState("analyzing");
      
      await analyzeMutation.mutateAsync({
        imageUrl: preview,
        imageKey: imageKey,
      });
    } catch (err) {
      setState("error");
      const errorMsg = err instanceof Error ? err.message : "Failed to process image";
      setError(errorMsg);
      toast.error(errorMsg);
    }
  };

  const getDescription = (className: string) => {
    const desc = getOPMDDescription(className);
    return desc?.clinical_details || "Clinical details not available";
  };

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container max-w-2xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Upload Clinical Image</h1>
          <p className="text-lg text-muted-foreground">
            Upload an oral clinical image for AI-powered OPMD analysis
          </p>
        </div>

        {state === "idle" || state === "error" ? (
          <>
            <Card
              ref={dragRef}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className="clinical-card border-2 border-dashed border-border cursor-pointer transition-all mb-6"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="text-center py-12">
                <UploadIcon className="h-12 w-12 text-accent mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Drag and drop your image</h3>
                <p className="text-muted-foreground mb-4">or click to browse</p>
                <p className="text-sm text-muted-foreground">JPG, JPEG, or PNG • Max 10MB</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png"
                onChange={(e) => e.target.files && handleFile(e.target.files[0])}
                className="hidden"
              />
            </Card>

            {error && (
              <Card className="clinical-card bg-destructive/5 border-destructive/20 mb-6">
                <div className="flex gap-3">
                  <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <p className="text-destructive">{error}</p>
                </div>
              </Card>
            )}

            {preview && (
              <Card className="clinical-card mb-6">
                <div className="mb-4">
                  <img src={preview} alt="Preview" className="w-full h-64 object-cover rounded-lg" />
                </div>
                <div className="flex gap-3">
                  <Button onClick={() => fileInputRef.current?.click()} variant="outline" className="flex-1">
                    Change Image
                  </Button>
                  <Button onClick={handleAnalyze} disabled={analyzeMutation.isPending} className="flex-1">
                    {analyzeMutation.isPending ? "Analyzing..." : "Analyze Image"}
                  </Button>
                </div>
              </Card>
            )}
          </>
        ) : state === "uploading" ? (
          <Card className="clinical-card text-center py-12">
            <Loader2 className="h-12 w-12 text-accent mx-auto mb-4 animate-spin" />
            <h3 className="text-lg font-semibold text-foreground">Uploading image...</h3>
            <p className="text-muted-foreground mt-2">Please wait while we process your file</p>
          </Card>
        ) : state === "analyzing" ? (
          <Card className="clinical-card text-center py-12">
            <Loader2 className="h-12 w-12 text-accent mx-auto mb-4 animate-spin" />
            <h3 className="text-lg font-semibold text-foreground">Analyzing image...</h3>
            <p className="text-muted-foreground mt-2">Our AI is examining the clinical image</p>
          </Card>
        ) : state === "success" && result ? (
          <Card className="clinical-card">
            <div className="text-center mb-8">
              <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-2xl font-semibold text-foreground mb-2">Analysis Complete</h3>
            </div>

            <div className="bg-accent/5 border border-accent/20 rounded-lg p-6 mb-8">
              <p className="text-sm text-muted-foreground mb-2">Predicted Classification</p>
              <h4 className="text-2xl font-bold text-accent mb-4">{result.predicted_class}</h4>
              <div className="flex items-end gap-2">
                <div className="flex-1 bg-accent/20 rounded-full h-2">
                  <div
                    className="bg-accent h-2 rounded-full transition-all"
                    style={{ width: `${result.confidence * 100}%` }}
                  />
                </div>
                <span className="font-semibold text-accent">{(result.confidence * 100).toFixed(1)}%</span>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
              <h4 className="font-semibold text-foreground mb-3">Clinical Information</h4>
              <p className="text-sm text-foreground leading-relaxed">{getDescription(result.predicted_class)}</p>
            </div>

            <div className="mb-8">
              <h4 className="font-semibold text-foreground mb-4">All Classification Scores</h4>
              <div className="space-y-3">
                {Object.entries(result.all_probabilities).map(([className, prob]: [string, any]) => (
                  <div key={className}>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium text-foreground">{className}</span>
                      <span className="text-sm text-muted-foreground">{(prob * 100).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-accent h-2 rounded-full transition-all"
                        style={{ width: `${prob * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Button onClick={() => navigate("/history")} variant="outline" className="flex-1">
                View History
              </Button>
              <Button
                onClick={() => {
                  setState("idle");
                  setFile(null);
                  setPreview(null);
                  setResult(null);
                }}
                className="flex-1"
              >
                Analyze Another Image
              </Button>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
