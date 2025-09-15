import os

from dotenv import load_dotenv
from flask import Flask, render_template, redirect
from flask_cors import CORS, cross_origin

from src.classifier.ClassifiedThresholdBased import LaptopClassifier
from src.classifier.ScoreClassifier import ScoreClassifier
from webapp.Expanded import expand_cpu, expand_gpu

app = Flask(__name__)
CORS(app, resources={r"/ClassifiedLaptop/*": {"origins": ['https://findyourlaptop.onrender.com','http://localhost:5173']}})  # Abilita CORS per tutte le rotte

conf = ScoreClassifier()
classifier = LaptopClassifier(conf)

load_dotenv()

# Rotta per la pagina principale
@app.route('/')
def index():
    # ottieni full path della cartella templates
    if os.getenv("DEBUG") == "1":
        print("DEBUG from env:", os.getenv("DEBUG"))
        print("Debug mode is on")
        base_dir = os.path.dirname(os.path.abspath(__file__))
        templates_path = os.path.join(base_dir, 'templates')
        return render_template('index.html', templates_path=templates_path)
    else:
        return redirect("https://findyourlaptop.onrender.com/")


@app.route('/ClassifiedLaptop/<name>', methods=['POST','OPTIONS'])
@cross_origin(origins=['https://findyourlaptop.onrender.com','http://localhost:5173'])  # Abilita CORS per questa rotta specifica
def ClassifiedLaptop(name):
    base_dir = os.path.dirname(os.path.abspath(__file__))
    laptop_path = os.path.join(base_dir, f'../../data/LaptopDataCleanedCategory.parquet')
    CocosPath = os.path.join(base_dir, f'../../data/cocos/{name}.json')
    if not os.path.exists(CocosPath):
        return 'Nodata'
    if not os.path.exists(laptop_path):
        return 'Nodata'

    try:
        result = classifier.classify_single(CocosPath, name, laptop_path)
        df=result.df
        df['CPU']=df['CPU'].apply(expand_cpu)
        df['GPU']=df['GPU'].apply(expand_gpu)
        if result.df is None:
            return 'Nodata'
        return df.to_json(orient='records')
    except Exception as e:
        print(e)
        return "Error: " + str(e), 500



if __name__ == '__main__':
    app.run(debug=True)
