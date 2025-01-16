import os

import pandas as pd
from flask import Flask, render_template, jsonify

from LaptopClassifier.src.Classifier.ClassifiedThresholdBased import ClassifiedThresholdBasedSingleData

app = Flask(__name__)


# Rotta per la pagina principale
@app.route('/')
def index():
    return render_template('index.html')


# Rotta per recuperare i dati da un file CSV
@app.route('/data/ClassifiedHighScore/<name>', methods=['POST'])
def ClassifiedHighScore(name):
    csv_file = f'../Data/ClassifiedHighScore/{name}.parquet'
    try:
        # Leggi il CSV e converti in JSON
        df = pd.read_parquet(csv_file)
        return df.to_json(orient='records')
    except FileNotFoundError:
        return jsonify(None)


@app.route('/data/ClassifiedThresholdBased/<name>', methods=['POST'])
def ClassifiedThresholdBased(name):
    base_dir = os.path.dirname(os.path.abspath(__file__))
    laptoppath = os.path.join(base_dir, f'../Data/LaptopDataCleanedCategory.parquet')
    CocosPath = os.path.join(base_dir, f'../Data/COCOS/{name}.txt')
    try:
        df = ClassifiedThresholdBasedSingleData(CocosPath, False, laptoppath)
        return df.to_json(orient='records')
    except FileNotFoundError:
        print("File non trovato")
        return jsonify(None)


@app.route('/data/ClassifiedBalancedThresholdBased/<name>', methods=['POST'])
def ClassifiedBalancedThresholdBased(name):
    base_dir = os.path.dirname(os.path.abspath(__file__))
    laptoppath = os.path.join(base_dir, f'../Data/LaptopDataCleanedCategory.parquet')
    CocosPath = os.path.join(base_dir, f'../Data/COCOS/{name}.txt')
    try:
        df = ClassifiedThresholdBasedSingleData(CocosPath, True, laptoppath)
        return df.to_json(orient='records')
    except FileNotFoundError:
        print("File non trovato")
        return jsonify(None)


if __name__ == '__main__':
    app.run(debug=True)
