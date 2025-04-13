import os

import pandas as pd
from flask import Flask, render_template, jsonify

from src.classifier.ClassifiedThresholdBased import ClassifiedThresholdBasedSingleData
from src.classifier.ScoreClassifier import ScoreClassifier

app = Flask(__name__)
conf = ScoreClassifier()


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
    laptoppath = os.path.join(base_dir, f'../../Data/LaptopDataCleanedCategory.parquet')
    CocosPath = os.path.join(base_dir, f'../../Data/COCOS/{name}.txt')
    try:
        df = ClassifiedThresholdBasedSingleData(CocosPath, False, laptoppath, conf)
        return df.to_json(orient='records')
    except Exception as e:
        print(e)
        return jsonify(None)


@app.route('/data/ClassifiedBalancedThresholdBased/<name>', methods=['POST'])
def ClassifiedBalancedThresholdBased(name):
    base_dir = os.path.dirname(os.path.abspath(__file__))
    laptop_path = os.path.join(base_dir, f'../../Data/LaptopDataCleanedCategory.parquet')
    CocosPath = os.path.join(base_dir, f'../../Data/COCOS/{name}.txt')

    try:
        df = ClassifiedThresholdBasedSingleData(CocosPath, True, laptop_path, conf)
        return df.to_json(orient='records')
    except Exception as e:
        print(e)
        return jsonify(None)


if __name__ == '__main__':
    app.run(debug=True)
