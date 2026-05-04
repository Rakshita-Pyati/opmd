# OPMD Classification - DenseNet-169 Training Pipeline

A complete deep learning pipeline for training and deploying a DenseNet-169 model to classify Oral Potentially Malignant Disorders (OPMD) from clinical images.

## Overview

This project provides a production-ready training pipeline for OPMD classification using transfer learning with DenseNet-169. The model can classify clinical oral images into 6 OPMD categories with high accuracy.

### Supported OPMD Categories

1. **Oral Leukoplakia** - White patches/plaques that cannot be scraped off
2. **Oral Submucous Fibrosis (OSMF)** - Progressive fibrosis with restricted mouth opening
3. **Oral Lichen Planus** - Autoimmune condition with reticular or erosive patterns
4. **Erythroplakia** - Red patches/plaques that cannot be scraped off
5. **Actinic Cheilitis Chronic** - Sun-exposed lip with atrophy and color changes
6. **Hyperplastic Candidiasis Planus** - Chronic fungal infection with white patches

## Project Structure

```
opmd-training/
├── data/
│   ├── train/              # Training images (70%)
│   ├── val/                # Validation images (15%)
│   └── test/               # Test images (15%)
├── models/                 # Trained models and weights
├── logs/                   # Training logs and history
├── results/                # Evaluation results and plots
├── train.py               # Main training script
├── predict.py             # Prediction script
├── generate_sample_data.py # Sample data generation
├── requirements.txt       # Python dependencies
├── DATASET_STRUCTURE.md   # Dataset organization guide
└── README.md             # This file
```

## Installation

### Prerequisites

- Python 3.8 or higher
- CUDA 11.0+ (for GPU acceleration, optional but recommended)
- 8GB+ RAM (16GB+ recommended for training)

### Setup

1. **Clone or download the project**

```bash
cd opmd-training
```

2. **Create virtual environment** (recommended)

```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. **Install dependencies**

```bash
pip install -r requirements.txt
```

## Dataset Preparation

### Option 1: Using Sample Data (Testing)

Generate synthetic sample data for testing:

```bash
python generate_sample_data.py
```

This creates 10 sample images per class in the train/val/test directories.

### Option 2: Using Real Clinical Data

1. **Organize your dataset** according to the structure in `DATASET_STRUCTURE.md`
2. **Place images** in the appropriate class folders
3. **Ensure minimum dataset size**:
   - Minimum: 50-100 images per class
   - Recommended: 200-500 images per class
   - Optimal: 500+ images per class

### Dataset Sources

Several public OPMD datasets are available:

- **Kaggle OPMD Dataset** - Labeled oral lesion images
- **Oral Cancer Dataset** - Various oral potentially malignant disorders
- **Dental Images Dataset** - Clinical oral photography

## Training

### Quick Start

Train the model with default configuration:

```bash
python train.py
```

### Training Configuration

Edit the `CONFIG` dictionary in `train.py` to customize:

```python
CONFIG = {
    'image_size': 224,           # Input image size
    'batch_size': 32,            # Batch size for training
    'epochs': 50,                # Number of training epochs
    'learning_rate': 0.001,      # Adam optimizer learning rate
    'validation_split': 0.15,    # Validation split percentage
    'data_dir': 'data/train',    # Training data directory
    'model_save_path': 'models/opmd_densenet169.h5',
    'weights_save_path': 'models/opmd_densenet169_weights.h5',
    'history_save_path': 'logs/training_history.json',
    'class_indices_path': 'models/class_indices.json'
}
```

### Training Process

The training pipeline includes:

1. **Data Loading** - Loads images from organized directories
2. **Data Augmentation** - Applies random transformations:
   - Rotation (±20°)
   - Horizontal flipping
   - Zoom (80-120%)
   - Brightness/contrast adjustment
3. **Model Building** - Creates DenseNet-169 with custom classification head
4. **Training** - Trains with:
   - Adam optimizer
   - Categorical cross-entropy loss
   - Early stopping (patience=10)
   - Learning rate reduction on plateau
5. **Evaluation** - Computes metrics on test set
6. **Visualization** - Generates training plots and confusion matrix

### Training Output

After training completes, you'll find:

- **models/opmd_densenet169.h5** - Full trained model
- **models/opmd_densenet169_weights.h5** - Model weights only
- **models/class_indices.json** - Class name to index mapping
- **logs/training_history.json** - Training history (loss, accuracy)
- **results/training_history.png** - Training/validation plots
- **results/confusion_matrix.png** - Confusion matrix visualization
- **results/evaluation_results.json** - Detailed evaluation metrics
- **results/training_config.json** - Training configuration used

## Prediction

### Single Image Prediction

Predict the OPMD class for a single image:

```bash
python predict.py --image path/to/image.jpg
```

Output:
```
======================================================================
OPMD CLASSIFICATION RESULTS
======================================================================

Image: path/to/image.jpg
Predicted Class: Oral Leukoplakia
Confidence: 92.45%

Top Predictions:
----------------------------------------------------------------------
  1. Oral Leukoplakia                          92.45%
  2. Hyperplastic Candidiasis Planus            5.32%
  3. Erythroplakia                              2.23%

All Class Probabilities:
----------------------------------------------------------------------
  Oral Leukoplakia                 ████████████████████████████████ 92.45%
  Hyperplastic Candidiasis Planus  ██                                5.32%
  Erythroplakia                    █                                 2.23%
  ...
```

### Batch Prediction

Predict for all images in a directory:

```bash
python predict.py --batch path/to/images/ --output results.json
```

This processes all JPG/PNG images in the directory and saves results to JSON.

### Custom Model Path

Use a different trained model:

```bash
python predict.py --image image.jpg \
  --model path/to/model.h5 \
  --classes path/to/class_indices.json
```

## Model Architecture

### DenseNet-169

DenseNet (Densely Connected Convolutional Networks) is a state-of-the-art architecture that:

- **Reuses features** through dense connections between layers
- **Reduces parameters** compared to ResNet
- **Improves gradient flow** for deeper networks
- **Achieves high accuracy** with fewer parameters

### Custom Classification Head

```
Input (224x224x3)
    ↓
DenseNet-169 (pre-trained on ImageNet)
    ↓
Global Average Pooling
    ↓
Dense (512, ReLU) + Dropout (0.5)
    ↓
Dense (256, ReLU) + Dropout (0.3)
    ↓
Dense (6, Softmax) → Output (6 OPMD classes)
```

## Performance Metrics

The model is evaluated using:

| Metric | Description |
|--------|-------------|
| **Accuracy** | Percentage of correct predictions |
| **Sensitivity (Recall)** | True positive rate for each class |
| **Specificity** | True negative rate for each class |
| **Precision** | Positive predictive value |
| **F1-Score** | Harmonic mean of precision and recall |
| **Cohen's Kappa** | Inter-rater agreement coefficient |
| **Confusion Matrix** | Detailed classification breakdown |

## Data Augmentation

Training data is augmented with:

- **Rotation**: ±20 degrees
- **Horizontal Flip**: 50% probability
- **Zoom**: 80-120% scale
- **Width/Height Shift**: ±20%
- **Brightness**: 80-120% range
- **Normalization**: ImageNet statistics

This helps the model generalize better and reduces overfitting.

## Transfer Learning

The model uses **transfer learning** with ImageNet pre-trained weights:

1. **Base Model**: DenseNet-169 trained on ImageNet (1.2M images, 1000 classes)
2. **Fine-tuning**: Freezes base model, trains only custom classification head
3. **Benefits**:
   - Faster training (fewer parameters to learn)
   - Better performance with limited data
   - Leverages learned features from ImageNet

## Tips for Best Results

### Data Collection

- **Collect diverse images** from different patients and lighting conditions
- **Ensure balanced dataset** with similar number of images per class
- **Include edge cases** and difficult-to-classify examples
- **Use high-quality images** (512x512 or higher resolution)

### Training

- **Start with sample data** to verify the pipeline works
- **Monitor validation loss** to detect overfitting
- **Use early stopping** to prevent unnecessary training
- **Adjust batch size** based on GPU memory (smaller if out of memory)
- **Increase epochs** if validation accuracy is still improving

### Prediction

- **Preprocess images** consistently (same size, normalization)
- **Check confidence scores** - low confidence may indicate uncertain predictions
- **Validate on test set** before deploying to production
- **Monitor predictions** for drift or distribution changes

## Troubleshooting

### Out of Memory (OOM)

- Reduce `batch_size` in CONFIG
- Reduce `image_size` (but minimum 224 for DenseNet)
- Close other applications

### Low Accuracy

- Increase dataset size (especially for minority classes)
- Verify dataset quality and labels
- Increase training epochs
- Adjust learning rate (try 0.0001 or 0.01)
- Use more aggressive data augmentation

### Training Slow

- Use GPU (CUDA) instead of CPU
- Reduce `image_size`
- Increase `batch_size` (if memory allows)
- Reduce number of training samples

### Model Not Found

- Verify model path is correct
- Ensure model was trained and saved successfully
- Check file permissions

## Integration with Web Application

To use the trained model in the web application:

1. **Export model** to TensorFlow Lite or ONNX format
2. **Copy model files** to web app backend
3. **Update prediction endpoint** to use trained model instead of LLM
4. **Test predictions** on sample images

See the web application documentation for integration details.

## References

- DenseNet Paper: [Densely Connected Convolutional Networks](https://arxiv.org/abs/1608.06993)
- ImageNet Dataset: [Large Scale Visual Recognition Challenge](http://www.image-net.org/)
- TensorFlow Documentation: [https://www.tensorflow.org/](https://www.tensorflow.org/)
- Keras API: [https://keras.io/](https://keras.io/)

## License

This project is provided as-is for educational and research purposes.

## Support

For issues or questions:

1. Check the troubleshooting section
2. Verify dataset structure matches DATASET_STRUCTURE.md
3. Review training logs in the `logs/` directory
4. Check TensorFlow/Keras documentation

## Author

Created by **Manus AI** - AI/ML Engineering Team

## Citation

If you use this project in your research, please cite:

```
@software{opmd_classification_2024,
  title={OPMD Classification - DenseNet-169 Training Pipeline},
  author={Manus AI},
  year={2024},
  url={https://github.com/manus-ai/opmd-classification}
}
```

---

**Last Updated**: April 2024
**Version**: 1.0.0
