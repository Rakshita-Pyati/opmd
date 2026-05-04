"""
Model Export and Conversion Utilities
Exports trained DenseNet-169 model to various formats for deployment.
"""

import os
import json
import tensorflow as tf
from tensorflow import keras
import numpy as np
import argparse

class ModelExporter:
    """Export trained model to various formats."""
    
    def __init__(self, model_path, class_indices_path):
        """Initialize exporter."""
        
        print("Loading model...")
        self.model = keras.models.load_model(model_path)
        
        with open(class_indices_path, 'r') as f:
            self.class_indices = json.load(f)
        
        print(f"Model loaded successfully")
        print(f"Classes: {list(self.class_indices.keys())}")
    
    def export_to_savedmodel(self, output_dir='models/saved_model'):
        """Export to TensorFlow SavedModel format."""
        
        print(f"\nExporting to SavedModel format...")
        
        os.makedirs(output_dir, exist_ok=True)
        self.model.save(output_dir, save_format='tf')
        
        print(f"✓ Saved to {output_dir}")
        print(f"  - Can be loaded with: keras.models.load_model('{output_dir}')")
        print(f"  - Can be served with TensorFlow Serving")
    
    def export_to_tflite(self, output_file='models/opmd_model.tflite'):
        """Export to TensorFlow Lite format for mobile/edge devices."""
        
        print(f"\nExporting to TensorFlow Lite format...")
        
        # Create converter
        converter = tf.lite.TFLiteConverter.from_keras_model(self.model)
        
        # Optimize for size and latency
        converter.optimizations = [tf.lite.Optimize.DEFAULT]
        converter.target_spec.supported_ops = [
            tf.lite.OpsSet.TFLITE_BUILTINS,
            tf.lite.OpsSet.SELECT_TF_OPS
        ]
        
        # Convert
        tflite_model = converter.convert()
        
        # Save
        os.makedirs(os.path.dirname(output_file), exist_ok=True)
        with open(output_file, 'wb') as f:
            f.write(tflite_model)
        
        print(f"✓ Saved to {output_file}")
        print(f"  - Size: {os.path.getsize(output_file) / 1024 / 1024:.2f} MB")
        print(f"  - Can be used on mobile (iOS/Android) and edge devices")
    
    def export_to_onnx(self, output_file='models/opmd_model.onnx'):
        """Export to ONNX format for cross-platform compatibility."""
        
        print(f"\nExporting to ONNX format...")
        
        try:
            import tf2onnx
            import onnx
            
            # Convert
            spec = (tf.TensorSpec((None, 224, 224, 3), tf.float32, name="input"),)
            output_path = output_file.replace('.onnx', '')
            
            model_proto, _ = tf2onnx.convert.from_keras(self.model, input_signature=spec, output_path=output_path)
            
            print(f"✓ Saved to {output_file}")
            print(f"  - Can be used with ONNX Runtime")
            print(f"  - Cross-platform compatibility (Windows, Linux, macOS)")
        
        except ImportError:
            print("⚠ ONNX export requires tf2onnx package")
            print("  Install with: pip install tf2onnx onnx")
    
    def export_weights_only(self, output_file='models/opmd_weights_only.h5'):
        """Export model weights only (smaller file)."""
        
        print(f"\nExporting weights only...")
        
        os.makedirs(os.path.dirname(output_file), exist_ok=True)
        self.model.save_weights(output_file)
        
        print(f"✓ Saved to {output_file}")
        print(f"  - Size: {os.path.getsize(output_file) / 1024 / 1024:.2f} MB")
        print(f"  - Use with: model.load_weights('{output_file}')")
    
    def create_inference_script(self, output_file='models/inference_example.py'):
        """Create example inference script."""
        
        print(f"\nCreating inference script...")
        
        script = '''"""
Example inference script for OPMD classification model.
"""

import tensorflow as tf
import numpy as np
from PIL import Image
import json

class OPMDInference:
    def __init__(self, model_path, class_indices_path):
        """Load model and class indices."""
        self.model = tf.keras.models.load_model(model_path)
        
        with open(class_indices_path, 'r') as f:
            self.class_indices = json.load(f)
        
        self.index_to_class = {v: k for k, v in self.class_indices.items()}
    
    def predict(self, image_path):
        """Predict OPMD class for image."""
        
        # Load and preprocess image
        img = Image.open(image_path).convert('RGB')
        img = img.resize((224, 224))
        img_array = np.array(img, dtype=np.float32) / 255.0
        img_array = np.expand_dims(img_array, axis=0)
        
        # Predict
        predictions = self.model.predict(img_array, verbose=0)
        pred_probs = predictions[0]
        
        # Get top prediction
        top_idx = np.argmax(pred_probs)
        top_class = self.index_to_class[int(top_idx)]
        top_confidence = float(pred_probs[top_idx])
        
        return {
            'predicted_class': top_class,
            'confidence': top_confidence,
            'all_probabilities': {
                self.index_to_class[i]: float(pred_probs[i])
                for i in range(len(pred_probs))
            }
        }

# Example usage
if __name__ == "__main__":
    inference = OPMDInference(
        model_path='opmd_densenet169.h5',
        class_indices_path='class_indices.json'
    )
    
    result = inference.predict('test_image.jpg')
    print(f"Predicted: {result['predicted_class']}")
    print(f"Confidence: {result['confidence']:.2%}")
'''
        
        os.makedirs(os.path.dirname(output_file), exist_ok=True)
        with open(output_file, 'w') as f:
            f.write(script)
        
        print(f"✓ Saved to {output_file}")
    
    def create_deployment_guide(self, output_file='DEPLOYMENT_GUIDE.md'):
        """Create deployment guide."""
        
        print(f"\nCreating deployment guide...")
        
        guide = '''# OPMD Model Deployment Guide

## Model Formats

### 1. TensorFlow SavedModel (Recommended for Production)
- **Format**: Directory with protocol buffers
- **Use Case**: TensorFlow Serving, cloud deployment
- **Size**: ~350 MB
- **Load**: `keras.models.load_model('saved_model')`

### 2. TensorFlow Lite (Mobile/Edge)
- **Format**: Binary file (.tflite)
- **Use Case**: Mobile apps, edge devices, IoT
- **Size**: ~85 MB (optimized)
- **Frameworks**: TensorFlow Lite, Core ML, MediaPipe

### 3. ONNX (Cross-Platform)
- **Format**: Open Neural Network Exchange
- **Use Case**: Multiple frameworks, platforms
- **Size**: ~350 MB
- **Frameworks**: PyTorch, ONNX Runtime, CoreML

### 4. Weights Only (Custom Architecture)
- **Format**: HDF5 weights file
- **Use Case**: Custom inference code
- **Size**: ~170 MB
- **Load**: `model.load_weights('weights.h5')`

## Deployment Options

### Option 1: TensorFlow Serving (Production)

```bash
# Start TensorFlow Serving
docker run -t --rm -p 8501:8501 \\
  -v /path/to/saved_model:/models/opmd \\
  -e MODEL_NAME=opmd \\
  tensorflow/serving

# Make prediction
curl -X POST http://localhost:8501/v1/models/opmd:predict \\
  -d '{"instances": [...]}'
```

### Option 2: Flask API

```python
from flask import Flask, request
import tensorflow as tf

app = Flask(__name__)
model = tf.keras.models.load_model('saved_model')

@app.route('/predict', methods=['POST'])
def predict():
    image = request.files['image']
    # Process image
    predictions = model.predict(image_array)
    return {'predictions': predictions.tolist()}
```

### Option 3: FastAPI

```python
from fastapi import FastAPI, File
import tensorflow as tf

app = FastAPI()
model = tf.keras.models.load_model('saved_model')

@app.post('/predict')
async def predict(file: UploadFile = File(...)):
    image = await file.read()
    # Process image
    predictions = model.predict(image_array)
    return {'predictions': predictions}
```

### Option 4: Mobile (iOS/Android)

**iOS (Core ML)**:
```python
# Convert to Core ML
import coremltools
mlmodel = coremltools.convert_model(model)
mlmodel.save('OPMD.mlmodel')
```

**Android (TensorFlow Lite)**:
```kotlin
// Load TFLite model
val interpreter = Interpreter(File("opmd_model.tflite"))
interpreter.run(inputArray, outputArray)
```

## Performance Considerations

| Format | Size | Latency | Memory | Platform |
|--------|------|---------|--------|----------|
| SavedModel | 350 MB | 50-100ms | 500 MB | Server |
| TFLite | 85 MB | 100-200ms | 100 MB | Mobile |
| ONNX | 350 MB | 50-100ms | 500 MB | Multi |
| Weights Only | 170 MB | 100-200ms | 200 MB | Custom |

## Best Practices

1. **Version Control**: Track model versions and performance metrics
2. **Monitoring**: Log predictions and monitor for data drift
3. **Fallback**: Implement fallback logic for failed predictions
4. **Validation**: Validate predictions before using in production
5. **Updates**: Plan for model retraining and updates
6. **Documentation**: Document model assumptions and limitations

## Troubleshooting

- **Out of Memory**: Use TFLite or quantized models
- **Slow Inference**: Use GPU acceleration or batch processing
- **Low Accuracy**: Verify input preprocessing matches training
- **Compatibility**: Test across target platforms
'''
        
        with open(output_file, 'w') as f:
            f.write(guide)
        
        print(f"✓ Saved to {output_file}")
    
    def export_all(self):
        """Export model to all formats."""
        
        print("\n" + "=" * 60)
        print("EXPORTING MODEL TO ALL FORMATS")
        print("=" * 60)
        
        self.export_to_savedmodel()
        self.export_to_tflite()
        self.export_weights_only()
        self.create_inference_script()
        self.create_deployment_guide()
        
        print("\n" + "=" * 60)
        print("EXPORT COMPLETE")
        print("=" * 60)
        print("\nGenerated files:")
        print("  - models/saved_model/        (TensorFlow SavedModel)")
        print("  - models/opmd_model.tflite   (TensorFlow Lite)")
        print("  - models/opmd_weights_only.h5 (Weights only)")
        print("  - models/inference_example.py (Inference script)")
        print("  - DEPLOYMENT_GUIDE.md        (Deployment guide)")

def main():
    """Main export script."""
    
    parser = argparse.ArgumentParser(description='Export OPMD model to various formats')
    parser.add_argument('--model', type=str, default='models/opmd_densenet169.h5',
                       help='Path to trained model')
    parser.add_argument('--classes', type=str, default='models/class_indices.json',
                       help='Path to class indices')
    parser.add_argument('--format', type=str, choices=['all', 'savedmodel', 'tflite', 'onnx', 'weights'],
                       default='all', help='Export format')
    
    args = parser.parse_args()
    
    exporter = ModelExporter(args.model, args.classes)
    
    if args.format == 'all':
        exporter.export_all()
    elif args.format == 'savedmodel':
        exporter.export_to_savedmodel()
    elif args.format == 'tflite':
        exporter.export_to_tflite()
    elif args.format == 'onnx':
        exporter.export_to_onnx()
    elif args.format == 'weights':
        exporter.export_weights_only()

if __name__ == "__main__":
    main()
