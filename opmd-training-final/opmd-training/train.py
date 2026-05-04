"""
DenseNet-169 Training Pipeline for OPMD Classification
Trains a pre-trained DenseNet-169 model on clinical OPMD images.
"""

import os
import json
import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers, models
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import DenseNet169
from sklearn.metrics import classification_report, confusion_matrix, cohen_kappa_score
import matplotlib.pyplot as plt
import seaborn as sns
from datetime import datetime

# Configuration
CONFIG = {
    'image_size': 224,
    'batch_size': 32,
    'epochs': 50,
    'learning_rate': 0.001,
    'validation_split': 0.15,
    'data_dir': 'data/train',
    'model_save_path': 'models/opmd_densenet169.h5',
    'weights_save_path': 'models/opmd_densenet169_weights.h5',
    'history_save_path': 'logs/training_history.json',
    'class_indices_path': 'models/class_indices.json'
}

# OPMD Categories
OPMD_CATEGORIES = [
    "Oral Leukoplakia",
    "Oral Submucous Fibrosis (OSMF)",
    "Oral Lichen Planus",
    "Erythroplakia",
    "Actinic Cheilitis Chronic",
    "Hyperplastic Candidiasis Planus"
]

def create_data_generators():
    """Create training and validation data generators with augmentation."""
    
    print("Creating data generators with augmentation...")
    
    # Training data generator with augmentation
    train_datagen = ImageDataGenerator(
        rescale=1.0 / 255.0,
        rotation_range=20,
        width_shift_range=0.2,
        height_shift_range=0.2,
        horizontal_flip=True,
        zoom_range=0.2,
        brightness_range=[0.8, 1.2],
        fill_mode='nearest',
        validation_split=CONFIG['validation_split']
    )
    
    # Validation data generator (only rescaling, no augmentation)
    val_datagen = ImageDataGenerator(rescale=1.0 / 255.0)
    
    return train_datagen, val_datagen

def load_data(train_datagen, val_datagen):
    """Load training and validation data."""
    
    print(f"Loading data from {CONFIG['data_dir']}...")
    
    # Training data
    train_generator = train_datagen.flow_from_directory(
        CONFIG['data_dir'],
        target_size=(CONFIG['image_size'], CONFIG['image_size']),
        batch_size=CONFIG['batch_size'],
        class_mode='categorical',
        subset='training',
        shuffle=True
    )
    
    # Validation data
    val_generator = train_datagen.flow_from_directory(
        CONFIG['data_dir'],
        target_size=(CONFIG['image_size'], CONFIG['image_size']),
        batch_size=CONFIG['batch_size'],
        class_mode='categorical',
        subset='validation',
        shuffle=False
    )
    
    # Get class indices
    class_indices = train_generator.class_indices
    
    print(f"Classes found: {list(class_indices.keys())}")
    print(f"Training samples: {train_generator.samples}")
    print(f"Validation samples: {val_generator.samples}")
    
    return train_generator, val_generator, class_indices

def build_model(num_classes):
    """Build DenseNet-169 model with custom classification layers."""
    
    print("Building DenseNet-169 model...")
    
    # Load pre-trained DenseNet-169
    base_model = DenseNet169(
        input_shape=(CONFIG['image_size'], CONFIG['image_size'], 3),
        include_top=False,
        weights='imagenet'
    )
    
    # Freeze base model layers
    base_model.trainable = False
    
    # Add custom classification head
    model = models.Sequential([
        base_model,
        layers.GlobalAveragePooling2D(),
        layers.Dense(512, activation='relu'),
        layers.Dropout(0.5),
        layers.Dense(256, activation='relu'),
        layers.Dropout(0.3),
        layers.Dense(num_classes, activation='softmax')
    ])
    
    print(f"Model created with {len(model.layers)} layers")
    print(f"Total parameters: {model.count_params():,}")
    
    return model, base_model

def compile_model(model):
    """Compile the model."""
    
    optimizer = keras.optimizers.Adam(learning_rate=CONFIG['learning_rate'])
    model.compile(
        optimizer=optimizer,
        loss='categorical_crossentropy',
        metrics=['accuracy', keras.metrics.TopKCategoricalAccuracy(k=2, name='top_2_accuracy')]
    )
    
    print("Model compiled successfully")

def train_model(model, train_generator, val_generator):
    """Train the model."""
    
    print("\nStarting training...")
    print(f"Epochs: {CONFIG['epochs']}")
    print(f"Batch size: {CONFIG['batch_size']}")
    print(f"Learning rate: {CONFIG['learning_rate']}\n")
    
    # Callbacks
    callbacks = [
        keras.callbacks.EarlyStopping(
            monitor='val_loss',
            patience=10,
            restore_best_weights=True,
            verbose=1
        ),
        keras.callbacks.ReduceLROnPlateau(
            monitor='val_loss',
            factor=0.5,
            patience=5,
            min_lr=1e-7,
            verbose=1
        ),
        keras.callbacks.ModelCheckpoint(
            CONFIG['weights_save_path'],
            monitor='val_accuracy',
            save_best_only=True,
            verbose=1
        )
    ]
    
    # Train model
    history = model.fit(
        train_generator,
        validation_data=val_generator,
        epochs=CONFIG['epochs'],
        callbacks=callbacks,
        verbose=1
    )
    
    return history

def evaluate_model(model, test_generator):
    """Evaluate model on test data."""
    
    print("\nEvaluating model on test data...")
    
    # Get predictions
    predictions = model.predict(test_generator)
    predicted_classes = np.argmax(predictions, axis=1)
    true_classes = test_generator.classes
    
    # Calculate metrics
    accuracy = np.mean(predicted_classes == true_classes)
    
    # Classification report
    class_names = list(test_generator.class_indices.keys())
    report = classification_report(
        true_classes,
        predicted_classes,
        target_names=class_names,
        output_dict=True
    )
    
    # Cohen's Kappa
    kappa = cohen_kappa_score(true_classes, predicted_classes)
    
    # Confusion matrix
    cm = confusion_matrix(true_classes, predicted_classes)
    
    print(f"\nTest Accuracy: {accuracy:.4f}")
    print(f"Cohen's Kappa: {kappa:.4f}")
    print("\nClassification Report:")
    print(classification_report(true_classes, predicted_classes, target_names=class_names))
    
    return {
        'accuracy': float(accuracy),
        'kappa': float(kappa),
        'confusion_matrix': cm.tolist(),
        'classification_report': report
    }

def plot_training_history(history):
    """Plot training history."""
    
    print("Plotting training history...")
    
    fig, axes = plt.subplots(1, 2, figsize=(14, 5))
    
    # Accuracy
    axes[0].plot(history.history['accuracy'], label='Training Accuracy')
    axes[0].plot(history.history['val_accuracy'], label='Validation Accuracy')
    axes[0].set_title('Model Accuracy')
    axes[0].set_xlabel('Epoch')
    axes[0].set_ylabel('Accuracy')
    axes[0].legend()
    axes[0].grid(True)
    
    # Loss
    axes[1].plot(history.history['loss'], label='Training Loss')
    axes[1].plot(history.history['val_loss'], label='Validation Loss')
    axes[1].set_title('Model Loss')
    axes[1].set_xlabel('Epoch')
    axes[1].set_ylabel('Loss')
    axes[1].legend()
    axes[1].grid(True)
    
    plt.tight_layout()
    plt.savefig('results/training_history.png', dpi=100, bbox_inches='tight')
    print("Saved training history plot to results/training_history.png")
    plt.close()

def plot_confusion_matrix(cm, class_names):
    """Plot confusion matrix."""
    
    print("Plotting confusion matrix...")
    
    plt.figure(figsize=(10, 8))
    sns.heatmap(
        cm,
        annot=True,
        fmt='d',
        cmap='Blues',
        xticklabels=class_names,
        yticklabels=class_names,
        cbar_kws={'label': 'Count'}
    )
    plt.title('Confusion Matrix - OPMD Classification')
    plt.ylabel('True Label')
    plt.xlabel('Predicted Label')
    plt.xticks(rotation=45, ha='right')
    plt.yticks(rotation=0)
    plt.tight_layout()
    plt.savefig('results/confusion_matrix.png', dpi=100, bbox_inches='tight')
    print("Saved confusion matrix to results/confusion_matrix.png")
    plt.close()

def save_results(model, history, evaluation_results, class_indices):
    """Save model and results."""
    
    print("\nSaving model and results...")
    
    # Create directories if they don't exist
    os.makedirs('models', exist_ok=True)
    os.makedirs('logs', exist_ok=True)
    os.makedirs('results', exist_ok=True)
    
    # Save model
    model.save(CONFIG['model_save_path'])
    print(f"Model saved to {CONFIG['model_save_path']}")
    
    # Save class indices
    with open(CONFIG['class_indices_path'], 'w') as f:
        json.dump(class_indices, f, indent=2)
    print(f"Class indices saved to {CONFIG['class_indices_path']}")
    
    # Save training history
    history_dict = {
        'accuracy': history.history['accuracy'],
        'val_accuracy': history.history['val_accuracy'],
        'loss': history.history['loss'],
        'val_loss': history.history['val_loss'],
    }
    
    with open(CONFIG['history_save_path'], 'w') as f:
        json.dump(history_dict, f, indent=2)
    print(f"Training history saved to {CONFIG['history_save_path']}")
    
    # Save evaluation results
    results_file = 'results/evaluation_results.json'
    with open(results_file, 'w') as f:
        json.dump(evaluation_results, f, indent=2)
    print(f"Evaluation results saved to {results_file}")
    
    # Save config
    config_file = 'results/training_config.json'
    with open(config_file, 'w') as f:
        json.dump(CONFIG, f, indent=2)
    print(f"Training config saved to {config_file}")

def main():
    """Main training pipeline."""
    
    print("=" * 60)
    print("OPMD Classification - DenseNet-169 Training Pipeline")
    print("=" * 60)
    print(f"Start time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
    
    # Create data generators
    train_datagen, val_datagen = create_data_generators()
    
    # Load data
    train_generator, val_generator, class_indices = load_data(train_datagen, val_datagen)
    
    # Build model
    num_classes = len(class_indices)
    model, base_model = build_model(num_classes)
    
    # Compile model
    compile_model(model)
    
    # Train model
    history = train_model(model, train_generator, val_generator)
    
    # Plot training history
    plot_training_history(history)
    
    # Load test data
    print("\nLoading test data...")
    test_datagen = ImageDataGenerator(rescale=1.0 / 255.0)
    test_generator = test_datagen.flow_from_directory(
        'data/test',
        target_size=(CONFIG['image_size'], CONFIG['image_size']),
        batch_size=CONFIG['batch_size'],
        class_mode='categorical',
        shuffle=False
    )
    
    # Evaluate model
    evaluation_results = evaluate_model(model, test_generator)
    
    # Plot confusion matrix
    cm = np.array(evaluation_results['confusion_matrix'])
    class_names = list(test_generator.class_indices.keys())
    plot_confusion_matrix(cm, class_names)
    
    # Save results
    save_results(model, history, evaluation_results, class_indices)
    
    print("\n" + "=" * 60)
    print(f"Training completed at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 60)
    print("\nResults saved to:")
    print("  - Model: models/opmd_densenet169.h5")
    print("  - Weights: models/opmd_densenet169_weights.h5")
    print("  - Class indices: models/class_indices.json")
    print("  - Training history: logs/training_history.json")
    print("  - Evaluation results: results/evaluation_results.json")
    print("  - Plots: results/")

if __name__ == "__main__":
    main()
