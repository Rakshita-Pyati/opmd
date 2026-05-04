"""
Generate sample OPMD clinical images for testing and demonstration.
Creates synthetic images for each OPMD category using PIL.
"""

import os
import random
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

# OPMD Categories
OPMD_CATEGORIES = [
    "Oral Leukoplakia",
    "Oral Submucous Fibrosis (OSMF)",
    "Oral Lichen Planus",
    "Erythroplakia",
    "Actinic Cheilitis Chronic",
    "Hyperplastic Candidiasis Planus"
]

# Color characteristics for each category (RGB)
CATEGORY_COLORS = {
    "Oral Leukoplakia": [(255, 240, 200), (240, 230, 180)],  # White/cream
    "Oral Submucous Fibrosis (OSMF)": [(200, 150, 100), (180, 120, 80)],  # Brown/tan
    "Oral Lichen Planus": [(150, 100, 150), (180, 120, 180)],  # Purple/violet
    "Erythroplakia": [(220, 80, 80), (200, 60, 60)],  # Red
    "Actinic Cheilitis Chronic": [(200, 100, 50), (220, 120, 60)],  # Orange/brown
    "Hyperplastic Candidiasis Planus": [(240, 220, 180), (255, 240, 200)]  # Cream/white
}

def generate_synthetic_image(category, size=(224, 224)):
    """Generate a synthetic clinical oral image for the given category."""
    
    # Create base image with skin tone
    base_color = (220, 180, 140)  # Skin tone
    img = Image.new('RGB', size, base_color)
    pixels = img.load()
    
    # Add noise to make it more realistic
    noise = np.random.randint(0, 30, (size[0], size[1], 3))
    img_array = np.array(img, dtype=np.int32)
    img_array += noise
    img_array = np.clip(img_array, 0, 255).astype(np.uint8)
    img = Image.fromarray(img_array)
    
    # Add lesion patch with category-specific color
    draw = ImageDraw.Draw(img, 'RGBA')
    
    # Random lesion position and size
    lesion_x = random.randint(40, size[0] - 100)
    lesion_y = random.randint(40, size[1] - 100)
    lesion_size = random.randint(60, 120)
    
    # Get category colors
    colors = CATEGORY_COLORS.get(category, [(200, 100, 100)])
    lesion_color = random.choice(colors)
    
    # Add semi-transparent lesion patch
    alpha = random.randint(150, 220)
    lesion_rgba = lesion_color + (alpha,)
    
    # Draw irregular lesion shape
    for _ in range(3):
        offset_x = random.randint(-20, 20)
        offset_y = random.randint(-20, 20)
        draw.ellipse(
            [lesion_x + offset_x, lesion_y + offset_y,
             lesion_x + lesion_size + offset_x, lesion_y + lesion_size + offset_y],
            fill=lesion_rgba
        )
    
    # Add texture details
    img = img.filter(ImageFilter.GaussianBlur(radius=2))
    
    # Add some clinical details (lines, patterns)
    draw = ImageDraw.Draw(img)
    for _ in range(random.randint(2, 5)):
        x1 = random.randint(0, size[0])
        y1 = random.randint(0, size[1])
        x2 = random.randint(0, size[0])
        y2 = random.randint(0, size[1])
        draw.line([(x1, y1), (x2, y2)], fill=(100, 100, 100, 50), width=1)
    
    return img

def create_sample_dataset(num_images_per_class=10):
    """Create sample dataset for all OPMD categories."""
    
    print("Generating sample OPMD dataset...")
    print(f"Creating {num_images_per_class} images per class")
    print(f"Total images: {num_images_per_class * len(OPMD_CATEGORIES)}\n")
    
    # Create train/val/test splits
    splits = {
        'train': int(num_images_per_class * 0.7),
        'val': int(num_images_per_class * 0.15),
        'test': int(num_images_per_class * 0.15)
    }
    
    for split, count in splits.items():
        split_dir = f"data/{split}"
        
        for category in OPMD_CATEGORIES:
            category_dir = os.path.join(split_dir, category)
            os.makedirs(category_dir, exist_ok=True)
            
            print(f"Generating {count} images for {category} ({split})...")
            
            for i in range(count):
                # Generate synthetic image
                img = generate_synthetic_image(category)
                
                # Save image
                filename = f"{category.replace('/', '_').replace(' ', '_')}_{i+1:03d}.jpg"
                filepath = os.path.join(category_dir, filename)
                img.save(filepath, quality=85)
            
            print(f"  ✓ Saved {count} images to {category_dir}")
    
    print("\n✓ Sample dataset created successfully!")
    print(f"Total images generated: {num_images_per_class * len(OPMD_CATEGORIES)}")
    print("Dataset structure:")
    print("  - Training: 70% of images")
    print("  - Validation: 15% of images")
    print("  - Testing: 15% of images")

if __name__ == "__main__":
    # Generate sample dataset with 10 images per class
    # Increase this number for more realistic training
    create_sample_dataset(num_images_per_class=10)
    
    print("\nNote: These are synthetic images for testing purposes.")
    print("For production use, replace with real clinical OPMD images.")
