"""
OPMD Classification Prediction Script
Uses trained DenseNet-169 model to classify new clinical oral images.
"""

import os
import json
import numpy as np
import tensorflow as tf
from tensorflow import keras
from PIL import Image
import argparse
from pathlib import Path

class OPMDClassifier:
    """OPMD Classification model wrapper."""
    
    def __init__(self, model_path, class_indices_path):
        """Initialize classifier with trained model."""
        
        print("Loading model and class indices...")
        
        # Load model
        self.model = keras.models.load_model(model_path)
        
        # Load class indices
        with open(class_indices_path, 'r') as f:
            self.class_indices = json.load(f)
        
        # Reverse mapping: index to class name
        self.index_to_class = {v: k for k, v in self.class_indices.items()}
        
        # Image size (must match training)
        self.image_size = 224
        
        print(f"Model loaded successfully")
        print(f"Classes: {list(self.class_indices.keys())}")
    
    def preprocess_image(self, image_path):
        """Preprocess image for prediction."""
        
        # Load image
        img = Image.open(image_path).convert('RGB')
        
        # Resize to model input size
        img = img.resize((self.image_size, self.image_size))
        
        # Convert to numpy array
        img_array = np.array(img, dtype=np.float32)
        
        # Normalize (ImageNet normalization)
        img_array = img_array / 255.0
        
        # Add batch dimension
        img_array = np.expand_dims(img_array, axis=0)
        
        return img_array
    
    def predict(self, image_path, top_k=3):
        """Predict OPMD class for given image."""
        
        # Preprocess image
        img_array = self.preprocess_image(image_path)
        
        # Get predictions
        predictions = self.model.predict(img_array, verbose=0)
        prediction_probs = predictions[0]
        
        # Get top-k predictions
        top_indices = np.argsort(prediction_probs)[::-1][:top_k]
        
        results = {
            'image_path': str(image_path),
            'predicted_class': self.index_to_class[int(top_indices[0])],
            'confidence': float(prediction_probs[top_indices[0]]),
            'all_probabilities': {}
        }
        
        # Add all probabilities
        for idx, class_name in self.index_to_class.items():
            results['all_probabilities'][class_name] = float(prediction_probs[idx])
        
        # Add top-k predictions
        results['top_predictions'] = []
        for rank, idx in enumerate(top_indices, 1):
            results['top_predictions'].append({
                'rank': rank,
                'class': self.index_to_class[int(idx)],
                'confidence': float(prediction_probs[idx])
            })
        
        return results
    
    def predict_batch(self, image_dir, output_file=None):
        """Predict for all images in a directory."""
        
        print(f"Processing images from {image_dir}...")
        
        results = []
        image_extensions = {'.jpg', '.jpeg', '.png', '.JPG', '.JPEG', '.PNG'}
        
        image_files = [
            f for f in os.listdir(image_dir)
            if os.path.splitext(f)[1] in image_extensions
        ]
        
        print(f"Found {len(image_files)} images")
        
        for i, image_file in enumerate(image_files, 1):
            image_path = os.path.join(image_dir, image_file)
            
            try:
                prediction = self.predict(image_path)
                results.append(prediction)
                
                print(f"[{i}/{len(image_files)}] {image_file}")
                print(f"  Predicted: {prediction['predicted_class']}")
                print(f"  Confidence: {prediction['confidence']:.4f}\n")
            
            except Exception as e:
                print(f"Error processing {image_file}: {str(e)}\n")
        
        # Save results if output file specified
        if output_file:
            with open(output_file, 'w') as f:
                json.dump(results, f, indent=2)
            print(f"Results saved to {output_file}")
        
        return results

def print_prediction_results(results):
    """Pretty print prediction results."""
    
    print("\n" + "=" * 70)
    print("OPMD CLASSIFICATION RESULTS")
    print("=" * 70)
    
    print(f"\nImage: {results['image_path']}")
    print(f"Predicted Class: {results['predicted_class']}")
    print(f"Confidence: {results['confidence']:.2%}\n")
    
    print("Top Predictions:")
    print("-" * 70)
    for pred in results['top_predictions']:
        print(f"  {pred['rank']}. {pred['class']:<40} {pred['confidence']:.2%}")
    
    print("\nAll Class Probabilities:")
    print("-" * 70)
    for class_name, prob in sorted(
        results['all_probabilities'].items(),
        key=lambda x: x[1],
        reverse=True
    ):
        bar_length = int(prob * 40)
        bar = "█" * bar_length + "░" * (40 - bar_length)
        print(f"  {class_name:<40} {bar} {prob:.2%}")
    
    print("\n" + "=" * 70)

def main():
    """Main prediction script."""
    
    parser = argparse.ArgumentParser(
        description='OPMD Classification Prediction'
    )
    parser.add_argument(
        '--image',
        type=str,
        help='Path to single image for prediction'
    )
    parser.add_argument(
        '--batch',
        type=str,
        help='Path to directory containing images for batch prediction'
    )
    parser.add_argument(
        '--model',
        type=str,
        default='models/opmd_densenet169.h5',
        help='Path to trained model'
    )
    parser.add_argument(
        '--classes',
        type=str,
        default='models/class_indices.json',
        help='Path to class indices JSON file'
    )
    parser.add_argument(
        '--output',
        type=str,
        help='Output file for batch predictions (JSON)'
    )
    
    args = parser.parse_args()
    
    # Validate arguments
    if not args.image and not args.batch:
        parser.print_help()
        return
    
    # Initialize classifier
    classifier = OPMDClassifier(args.model, args.classes)
    
    # Single image prediction
    if args.image:
        if not os.path.exists(args.image):
            print(f"Error: Image file not found: {args.image}")
            return
        
        results = classifier.predict(args.image)
        print_prediction_results(results)
    
    # Batch prediction
    if args.batch:
        if not os.path.isdir(args.batch):
            print(f"Error: Directory not found: {args.batch}")
            return
        
        results = classifier.predict_batch(args.batch, args.output)

if __name__ == "__main__":
    main()
