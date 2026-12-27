# Find Your Laptop

A laptop recommender I built for my bachelor's thesis in Computer Science (University of Turin, 2025). You say what you need the laptop for, either by picking one or two categories or by writing a sentence, and it ranks the models that fit.

The part I care about most is how two categories get combined. A "gaming laptop for studying" is not simply a laptop that appears in both lists: some traits of one category cancel out traits of the other. To handle that I used T<sup>CL</sup>, a description logic built around the idea of *typical* properties.

## How it works

**Prototypes.** The pipeline groups the laptops into eight base categories (gaming, workstation, creative, travel, education, everyday, professional, office) and extracts a prototype for each one. A prototype has *typical* properties, each with a weight, and *rigid* ones that can't be violated. For example, gaming rigidly requires a dedicated GPU and excludes an i3.

**Combination.** Every ordered pair of categories becomes a hybrid, 56 in total. The first category (the head) and the second (the modifier) are merged following COCOS, and typical properties that clash with a rigid one are dropped. In Gaming + Everyday, the i3 that is typical of everyday laptops disappears. The HermiT reasoner then checks that the result is consistent.

**Ranking.** Each laptop is scored against the head and the modifier of the chosen hybrid.

**Text search.** I added this after the thesis. Queries in Italian, English, Spanish, French or German are matched against the catalog with multilingual sentence embeddings, then adjusted using the constraints found in the text (budget, weight, brands to avoid and so on). The categories mentioned in the sentence are also combined with T<sup>CL</sup>, and that score makes up about a third of the ranking: "gaming laptop that I can use in the office" uses the same Gaming + Office hybrid as the category search.

## The interface

![Home page with the search box](docs/screenshots/home.png)

You can write what you need or switch to the eight categories and pick a main use and, optionally, a second one. The budget slider sets a maximum price, while the four price tiers also move the models in that range to the top. Operating system, RAM, processor and the other specs are in the advanced filters.

![Search results](docs/screenshots/results.png)

Each result shows its price, its main specs and how well it matches the request. The full spec sheet opens from "Details".

Up to three laptops can be compared. With two, the page shows how far apart they are ("€145 cheaper", "0.25 kg lighter"). With three, it names the best and the worst on each point. A spec is judged only when it is known for every laptop, and ties have no winner. The full table is one click away.

![Comparison between two laptops](docs/screenshots/comparison.png)

The interface is available in Italian, English, Spanish, French and German, has a light and a dark theme, and works on phones:

<img src="docs/screenshots/mobile.png" alt="Search results on a phone" width="280">

## Running it

With Docker:

```bash
git clone https://github.com/Antonino545/FindYourLaptop.git
cd FindYourLaptop
docker compose up --build
```

Then open http://localhost:3000.

Without Docker you need Python 3.11+ and Node 20+. The dataset files are stored with Git LFS, so run `git lfs pull` if they weren't downloaded with the clone.

Backend, on port 5000 (API docs at `/docs`):

```bash
cd Python
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python webapp/app.py
```

Frontend, in another terminal, on http://localhost:5173:

```bash
cd React
npm install
npm run dev
```

## Rebuilding the data

The processed data is already in `data/`, so you only need this if you change the cleaning rules or the categories. It requires Java, because HermiT runs on the JVM.

```bash
cd Python
python pipeline/run_pipeline.py
```

If the raw catalog isn't in `data/raw/`, it is downloaded from Hugging Face. The steps are: load into SQLite, clean the specs, assign the base categories, build prototypes and hybrids, compute the embeddings.

To rebuild only prototypes and hybrids:

```bash
python pipeline/run_pipeline.py --only-tcl
```

## Feedback

Messages sent from the feedback form are stored in a SQLite database, `logs/feedback.db`. With Docker Compose it lives in the `backend-data` volume, at `/data/logs/feedback.db`. To read the latest ones:

```bash
sqlite3 logs/feedback.db "SELECT timestamp, feedback_reason, feedback, query FROM feedback ORDER BY id DESC LIMIT 20"
```

## Tests

```bash
cd Python/test
pip install pytest
python -m pytest
```

```bash
cd React
npm test
npm run lint
```

## Project layout

```
Python/pipeline/       download, cleaning, categories
Python/src/prototype/  category prototypes
Python/src/cocos/      category combination and conflict checks
Python/src/onto/       ontology and HermiT
Python/src/classifier/ scoring, embeddings
Python/webapp/         Flask API and text search
React/                 web interface
data/                  processed catalog, prototypes, hybrids, embeddings
```

## Data and limits

The catalog comes from the [Amazon Laptop Product Catalog](https://huggingface.co/datasets/naga-jay/amazon-laptop-product-catalog): 30,443 listings, 12,677 after cleaning.

- It stops at 2023, so prices and models are out of date. This is a prototype, not a shopping guide.
- About half of the listings have no price, and none has battery life.
- Specs were typed in by sellers. The pipeline cross-checks them with the title, but some mistakes remain, and many listings only say "Core i7" without the exact model.
- The numbers here don't match the ones in the thesis, because categories and cleaning rules have changed since then.

Links to Amazon are plain product links, with no affiliate codes.

## References

- A. Lieto, G. L. Pozzato, A. Valese, *COCOS: a typicality based COncept COmbination System*, CILC 2018.
- E. Chiodino et al., *A Knowledge-Based System for the Dynamic Generation and Classification of Novel Contents in Multimedia Broadcasting*, ECAI 2020.

## Author

Antonino Incorvaia, [ciao@antoninoincorvaia.com](mailto:ciao@antoninoincorvaia.com)

Released under the MIT License.
