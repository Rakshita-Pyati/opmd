# OPMD Training - Quick Start Guide

Get your OPMD classification model trained in 5 minutes!

## 1. Install Dependencies (1 minute)

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install packages
pip install -r requirements.txt
```

## 2. Generate Sample Data (2 minutes)

Start with synthetic data to test the pipeline:

```bash
python generate_sample_data.py
```

This creates 60 sample images (10 per class) in `data/train`, `data/val`, and `data/test`.

## 3. Train Model (1-2 minutes with sample data)

```bash
python train.py
```

The script will:
- Load training data
- Build DenseNet-169 model
- Train for up to 50 epochs (stops early if no improvement)
- Evaluate on test set
- Save model and results

**Expected output:**
```
Training completed at 2024-04-26 12:34:56
Results saved to:
  - Model: models/opmd_densenet169.h5
  - Weights: models/opmd_densenet169_weights.h5
  - Class indices: models/class_indices.json
  - Training history: logs/training_history.json
  - Evaluation results: results/evaluation_results.json
```

## 4. Make Predictions (30 seconds)

Test the trained model:

```bash
# Single image
python predict.py --image data/test/Oral\ Leukoplakia/image_001.jpg

# Batch prediction
python predict.py --batch data/test/ --output predictions.json
```

## 5. Export Model (30 seconds)

Export to multiple formats for deployment:

```bash
python export_model.py --format all
```

Generates:
- `models/saved_model/` - TensorFlow SavedModel
- `models/opmd_model.tflite` - Mobile/edge format
- `models/opmd_weights_only.h5` - Weights only
- `DEPLOYMENT_GUIDE.md` - Deployment instructions

## Using Real Data

Replace sample data with your own clinical images:

1. **Organize images** by class:
   ```
   data/train/
   ├── Oral Leukoplakia/
   ├── Oral Submucous Fibrosis (OSMF)/
   ├── Oral Lichen Planus/
   ├── Erythroplakia/
   ├── Actinic Cheilitis Chronic/
   └── Hyperplastic Candidiasis Planus/
   ```

2. **Run training** with your data:
   ```bash
   python train.py
   ```

3. **Monitor results** in `results/` folder

## Customize Training

Edit `CONFIG` in `train.py`:

```python
CONFIG = {
    'image_size': 224,        # Input size
    'batch_size': 32,         # Batch size
    'epochs': 50,             # Max epochs
    'learning_rate': 0.001,   # Learning rate
    # ... other settings
}
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Out of memory | Reduce `batch_size` in CONFIG |
| Training slow | Use GPU or reduce `image_size` |
| Low accuracy | Use more training data (200+ per class) |
| Model not found | Check file paths are correct |

## File Structure After Training

```
opmd-training/
├── data/
│   ├── train/          # Training images
│   ├── val/            # Validation images
│   └── test/           # Test images
├── models/
│   ├── opmd_densenet169.h5          # Full model
│   ├── opmd_densenet169_weights.h5  # Weights only
│   ├── class_indices.json           # Class mapping
│   ├── saved_model/                 # SavedModel format
│   ├── opmd_model.tflite            # Mobile format
│   └── inference_example.py         # Example code
├── logs/
│   └── training_history.json        # Training metrics
├── results/
│   ├── training_history.png         # Accuracy/loss plots
│   ├── confusion_matrix.png         # Classification matrix
│   ├── evaluation_results.json      # Detailed metrics
│   └── training_config.json         # Config used
└── README.md                        # Full documentation
```

## Next Steps

1. **Evaluate Results** - Check plots in `results/`
2. **Deploy Model** - Follow `DEPLOYMENT_GUIDE.md`
3. **Integrate with Web App** - Use exported model in web application
4. **Monitor Performance** - Track predictions in production
5. **Retrain** - Update model with new data periodically

## Key Metrics to Monitor

| Metric | Target |
|--------|--------|
| Accuracy | >90% |
| Sensitivity (per class) | >85% |
| Specificity (per class) | >90% |
| Cohen's Kappa | >0.85 |

## Performance Tips

- **More data = Better accuracy** (aim for 200+ per class)
- **Balanced dataset** helps all classes equally
- **High-quality images** (512x512+) improve results
- **Data augmentation** helps with limited data
- **Early stopping** prevents overfitting

## Support

For detailed information, see:
- `README.md` - Complete documentation
- `DATASET_STRUCTURE.md` - Dataset organization
- `DEPLOYMENT_GUIDE.md` - Deployment options
- `train.py` - Training implementation
- `predict.py` - Prediction examples

---

**Ready to train?** Start with: `python generate_sample_data.py && python train.py`
