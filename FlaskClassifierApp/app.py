import pandas as pd
from flask import Flask, render_template, jsonify

app = Flask(__name__)


# Rotta per la pagina principale
@app.route('/')
def index():
    return render_template('index.html')


# Rotta per recuperare i dati da un file CSV
@app.route('/data/ClassifiedHighScore/<name>', methods=['POST'])
def ClassifiedHighScore(name):
    csv_file = f'/Users/antonino/Documents/Project/Unito Project/Stage/Data/ClassifiedHighScore/{name}.parquet'
    try:
        # Leggi il CSV e converti in JSON
        df = pd.read_parquet(csv_file)
        return df.to_json(orient='records')
    except FileNotFoundError:
        return jsonify(None)


@app.route('/data/ClassifiedThresholdBased/<name>', methods=['POST'])
def ClassifiedThresholdBased(name):
    csv_file = f'/Users/antonino/Documents/Project/Unito Project/Stage/Data/ClassifiedThresholdBased/{name}.parquet'
    try:
        # Leggi il CSV e converti in JSON
        df = pd.read_parquet(csv_file)
        return df.to_json(orient='records')
    except FileNotFoundError:
        print("File non trovato")
        return jsonify(None)


@app.route('/data/ClassifiedBalancedThresholdBased/<name>', methods=['POST'])
def ClassifiedBalancedThresholdBased(name):
    csv_file = f'/Users/antonino/Documents/Project/Unito Project/Stage/Data/ClassifiedBalancedThresholdBased/{name}.parquet'
    try:
        # Leggi il CSV e converti in JSON
        df = pd.read_parquet(csv_file)
        return df.to_json(orient='records')
    except FileNotFoundError:
        print("File non trovato")
        return jsonify(None)


if __name__ == '__main__':
    app.run(debug=True)
