# OPMD Clinical Dataset Structure

## Expected Directory Layout

```
data/
├── train/
│   ├── Oral Leukoplakia/
│   │   ├── image_001.jpg
│   │   ├── image_002.jpg
│   │   └── ...
│   ├── Oral Submucous Fibrosis (OSMF)/
│   │   ├── image_001.jpg
│   │   └── ...
│   ├── Oral Lichen Planus/
│   ├── Erythroplakia/
│   ├── Actinic Cheilitis Chronic/
│   └── Hyperplastic Candidiasis Planus/
├── val/
│   ├── Oral Leukoplakia/
│   ├── Oral Submucous Fibrosis (OSMF)/
│   ├── Oral Lichen Planus/
│   ├── Erythroplakia/
│   ├── Actinic Cheilitis Chronic/
│   └── Hyperplastic Candidiasis Planus/
└── test/
    ├── Oral Leukoplakia/
    ├── Oral Submucous Fibrosis (OSMF)/
    ├── Oral Lichen Planus/
    ├── Erythroplakia/
    ├── Actinic Cheilitis Chronic/
    └── Hyperplastic Candidiasis Planus/
```

## Class Labels

The model classifies images into 6 OPMD categories:

1. **Oral Leukoplakia** - White patches/plaques that cannot be scraped off
2. **Oral Submucous Fibrosis (OSMF)** - Progressive fibrosis with restricted mouth opening
3. **Oral Lichen Planus** - Autoimmune condition with reticular or erosive patterns
4. **Erythroplakia** - Red patches/plaques that cannot be scraped off
5. **Actinic Cheilitis Chronic** - Sun-exposed lip with atrophy and color changes
6. **Hyperplastic Candidiasis Planus** - Chronic fungal infection with white patches

## Image Requirements

- **Format**: JPG, JPEG, or PNG
- **Minimum Resolution**: 224x224 pixels (will be resized to 224x224)
- **Recommended Resolution**: 512x512 or higher
- **Color Space**: RGB (3 channels)
- **File Size**: < 10 MB per image

## Dataset Split Recommendations

- **Training Set**: 70% of total images (for model learning)
- **Validation Set**: 15% of total images (for hyperparameter tuning)
- **Test Set**: 15% of total images (for final evaluation)

## Minimum Dataset Size

For effective transfer learning with DenseNet-169:
- **Minimum**: 50-100 images per class (300-600 total)
- **Recommended**: 200-500 images per class (1,200-3,000 total)
- **Optimal**: 500+ images per class (3,000+ total)

## Data Augmentation

The training pipeline automatically applies:
- Random rotation (±20 degrees)
- Random horizontal flipping
- Random zoom (80-120%)
- Random brightness/contrast adjustment
- Normalization using ImageNet statistics

This helps the model generalize better with limited data.

## Public OPMD Datasets

Several public datasets are available for OPMD research:

1. **OPMD Dataset (Kaggle)** - Contains labeled oral lesion images
2. **Oral Cancer Dataset** - Includes various oral potentially malignant disorders
3. **Dental Images Dataset** - Contains clinical oral photography

You can download these datasets and organize them according to the structure above.

## Data Preparation Script

Use the provided `prepare_dataset.py` script to:
- Validate image formats
- Resize images to 224x224
- Split data into train/val/test sets
- Generate dataset statistics
- Check for class imbalance
