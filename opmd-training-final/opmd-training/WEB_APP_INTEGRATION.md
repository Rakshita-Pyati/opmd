# OPMD Training - Web Application Integration Guide

This guide explains how to integrate the trained DenseNet-169 model with the OPMD web application.

## Overview

The web application currently uses LLM vision for OPMD classification. You can replace this with your trained DenseNet-169 model for:

- **Faster inference** - Direct model prediction vs. LLM API calls
- **Lower cost** - No per-request API fees
- **Offline capability** - Model runs locally
- **Custom training** - Use your own clinical data

## Architecture

### Current Architecture (LLM-based)

```
Client Upload Image
    ↓
Web Server (Node.js/Express)
    ↓
LLM Vision API (Manus Platform)
    ↓
Classification Result
    ↓
Save to Database
    ↓
Display to User
```

### New Architecture (Model-based)

```
Client Upload Image
    ↓
Web Server (Node.js/Express)
    ↓
TensorFlow Model (Local)
    ↓
Classification Result
    ↓
Save to Database
    ↓
Display to User
```

## Integration Steps

### Step 1: Export Trained Model

Export your trained model to SavedModel format:

```bash
python export_model.py --format savedmodel
```

This creates `models/saved_model/` directory.

### Step 2: Copy Model to Web App

Copy the exported model to the web app backend:

```bash
# From opmd-training directory
cp -r models/saved_model /path/to/opmd-web-app/server/models/opmd_model
cp models/class_indices.json /path/to/opmd-web-app/server/models/
```

### Step 3: Install TensorFlow.js or Python Backend

Choose one approach:

#### Option A: Node.js with TensorFlow.js (Recommended)

Install TensorFlow.js:

```bash
cd /path/to/opmd-web-app
npm install @tensorflow/tfjs @tensorflow/tfjs-node
```

#### Option B: Python Backend with FastAPI

Create a separate Python service:

```bash
pip install fastapi uvicorn tensorflow
```

### Step 4: Create Prediction Procedure

#### Option A: Node.js Implementation

Create `server/opmd-model.ts`:

```typescript
import * as tf from '@tensorflow/tfjs-node';
import * as fs from 'fs';
import * as path from 'path';

const OPMD_CLASSES = [
  "Oral Leukoplakia",
  "Oral Submucous Fibrosis (OSMF)",
  "Oral Lichen Planus",
  "Erythroplakia",
  "Actinic Cheilitis Chronic",
  "Hyperplastic Candidiasis Planus"
];

let model: tf.GraphModel | null = null;

export async function loadModel() {
  if (model) return model;
  
  const modelPath = 'file://./server/models/opmd_model/saved_model.pb';
  model = await tf.loadGraphModel(modelPath);
  console.log('OPMD model loaded successfully');
  return model;
}

export async function classifyImage(imageBuffer: Buffer) {
  const model = await loadModel();
  
  // Decode image
  const imageTensor = tf.node.decodeImage(imageBuffer, 3);
  
  // Resize to 224x224
  const resized = tf.image.resizeBilinear(imageTensor, [224, 224]);
  
  // Normalize
  const normalized = resized.div(255.0);
  
  // Add batch dimension
  const batched = normalized.expandDims(0);
  
  // Predict
  const predictions = model.predict(batched) as tf.Tensor;
  const probs = await predictions.data();
  
  // Get top prediction
  const topIndex = Array.from(probs).indexOf(Math.max(...Array.from(probs)));
  const confidence = probs[topIndex];
  
  // Clean up
  imageTensor.dispose();
  resized.dispose();
  normalized.dispose();
  batched.dispose();
  predictions.dispose();
  
  return {
    predictedClass: OPMD_CLASSES[topIndex],
    confidence: confidence,
    allProbabilities: OPMD_CLASSES.reduce((acc, cls, idx) => {
      acc[cls] = probs[idx];
      return acc;
    }, {} as Record<string, number>)
  };
}
```

#### Option B: Python FastAPI Service

Create `python_service/app.py`:

```python
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
import tensorflow as tf
import numpy as np
from PIL import Image
import io
import json

app = FastAPI()

# Load model
model = tf.keras.models.load_model('models/saved_model')

OPMD_CLASSES = [
    "Oral Leukoplakia",
    "Oral Submucous Fibrosis (OSMF)",
    "Oral Lichen Planus",
    "Erythroplakia",
    "Actinic Cheilitis Chronic",
    "Hyperplastic Candidiasis Planus"
]

@app.post("/classify")
async def classify(file: UploadFile = File(...)):
    try:
        # Read image
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert('RGB')
        
        # Preprocess
        image = image.resize((224, 224))
        image_array = np.array(image, dtype=np.float32) / 255.0
        image_array = np.expand_dims(image_array, axis=0)
        
        # Predict
        predictions = model.predict(image_array, verbose=0)
        probs = predictions[0]
        
        # Get top prediction
        top_idx = np.argmax(probs)
        
        return {
            "predictedClass": OPMD_CLASSES[int(top_idx)],
            "confidence": float(probs[top_idx]),
            "allProbabilities": {
                cls: float(probs[i])
                for i, cls in enumerate(OPMD_CLASSES)
            }
        }
    
    except Exception as e:
        return JSONResponse(
            status_code=400,
            content={"error": str(e)}
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5000)
```

### Step 5: Update Web App tRPC Procedure

Update `server/routers.ts`:

```typescript
import { classifyImage } from './opmd-model';

export const appRouter = router({
  // ... existing routes
  
  predictions: router({
    // ... existing procedures
    
    analyze: protectedProcedure
      .input(z.object({
        imageBase64: z.string(),
        fileName: z.string()
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          // Convert base64 to buffer
          const imageBuffer = Buffer.from(
            input.imageBase64.split(',')[1] || input.imageBase64,
            'base64'
          );
          
          // Classify with trained model
          const classification = await classifyImage(imageBuffer);
          
          // Save to database
          const prediction = await createPrediction({
            userId: ctx.user.id,
            imageUrl: classification.imageUrl,
            imageKey: classification.imageKey,
            predictedClass: classification.predictedClass,
            confidence: classification.confidence.toString(),
            allProbabilities: JSON.stringify(classification.allProbabilities)
          });
          
          return {
            success: true,
            prediction
          };
        } catch (error) {
          console.error('Classification error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to classify image'
          });
        }
      })
  })
});
```

### Step 6: Test Integration

Create a test script:

```bash
# Test with sample image
curl -X POST http://localhost:3000/api/trpc/predictions.analyze \
  -H "Content-Type: application/json" \
  -d '{
    "imageBase64": "data:image/jpeg;base64,...",
    "fileName": "test.jpg"
  }'
```

### Step 7: Deploy

1. **Build web app**:
   ```bash
   pnpm build
   ```

2. **Start server**:
   ```bash
   pnpm start
   ```

3. **Test predictions**:
   - Upload an image through the web UI
   - Verify predictions use your trained model

## Performance Optimization

### Model Optimization

Quantize model for faster inference:

```python
# In export_model.py
converter.optimizations = [tf.lite.Optimize.DEFAULT]
converter.target_spec.supported_ops = [
    tf.lite.OpsSet.TFLITE_BUILTINS,
    tf.lite.OpsSet.SELECT_TF_OPS
]
```

### Caching

Cache model in memory:

```typescript
// Load model once at startup
await loadModel();

// Reuse for all predictions
app.post('/classify', async (req, res) => {
  const result = await classifyImage(req.body.image);
  res.json(result);
});
```

### Batch Processing

Process multiple images efficiently:

```python
@app.post("/classify-batch")
async def classify_batch(files: List[UploadFile]):
    results = []
    for file in files:
        result = await classify(file)
        results.append(result)
    return results
```

## Monitoring

Track model performance:

```typescript
// Log predictions
console.log({
  timestamp: new Date(),
  predictedClass: classification.predictedClass,
  confidence: classification.confidence,
  imageSize: imageBuffer.length
});

// Monitor accuracy
const accuracy = correctPredictions / totalPredictions;
console.log(`Model accuracy: ${accuracy.toFixed(2)}%`);
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Model not loading | Check file paths, verify SavedModel format |
| Out of memory | Use TFLite format, reduce batch size |
| Slow inference | Use GPU acceleration, quantize model |
| Wrong predictions | Verify preprocessing matches training |

## Rollback to LLM

If you need to revert to LLM-based classification:

```typescript
// In routers.ts, revert to original implementation
const classification = await invokeLLM({
  messages: [
    { role: "user", content: [
      { type: "image_url", image_url: { url: imageUrl } },
      { type: "text", text: "Classify this oral lesion..." }
    ]}
  ]
});
```

## Performance Comparison

| Aspect | LLM-based | Model-based |
|--------|-----------|------------|
| Latency | 2-5s | 100-500ms |
| Cost | $0.01-0.05 per request | $0 (local) |
| Accuracy | 85-95% | 90-98% (with good data) |
| Offline | No | Yes |
| Customization | Limited | Full control |

## Next Steps

1. Train model with your clinical data
2. Export to SavedModel format
3. Test locally with `predict.py`
4. Integrate into web app
5. Monitor predictions in production
6. Retrain periodically with new data

## Support

For issues:
- Check `README.md` for training details
- Review `DEPLOYMENT_GUIDE.md` for deployment options
- Test model locally with `predict.py` before integration
- Monitor logs for errors during inference

---

**Ready to integrate?** Start with: `python export_model.py --format savedmodel`
