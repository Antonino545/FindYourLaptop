from flask import Flask, render_template, jsonify, request
import pandas as pd
import os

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

@app.route('/data/ThresholdBasedClassifier/<name>', methods=['POST'])
def ThresholdBasedClassifier(name):
    csv_file = f'../Data/Classified/{name}.parquet'
    try:
        # Leggi il CSV e converti in JSON
        df = pd.read_parquet(csv_file)
        return df.to_json(orient='records')
    except FileNotFoundError:
        return jsonify(None)


if __name__ == '__main__':
    app.run(debug=True)
