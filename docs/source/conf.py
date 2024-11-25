import os
import sys
import shutil
import sphinx_rtd_theme

# Aggiungi il percorso della cartella src per trovare TesiLaptop
sys.path.insert(0, os.path.abspath('../../src'))

# -- Project information -----------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#project-information
project = 'Stage'
copyright = '2024, Antonino Incorvaia'
author = 'Antonino Incorvaia'

# -- General configuration ---------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#general-configuration
extensions = ['nbsphinx', 'sphinx.ext.autodoc', 'sphinx.ext.napoleon', 'sphinx.ext.viewcode']

templates_path = ['_templates']
exclude_patterns = []

# -- Options for HTML output -------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#options-for-html-output
# In conf.py
html_theme = 'pydata_sphinx_theme'
html_static_path = ['_static']
html_theme_options = {
    "navigation_depth": 2,

    "show_prev_next": False
}

# Definisci il percorso della cartella src e docs/_examples
src_dir = os.path.abspath('../../DataCleanandAnalytics')
dest_dir = os.path.join(os.path.abspath('.'), '_examples')

# Pulisci la cartella _examples prima di copiare i nuovi file
if os.path.exists(dest_dir):
    shutil.rmtree(dest_dir)
print(f'Cancellata la cartella {dest_dir}')
# Crea la cartella _examples
os.makedirs(dest_dir)
print(f'Crea la cartella {dest_dir}')
# Copia solo i file .ipynb dalla cartella src a docs/_examples
for file_name in os.listdir(src_dir):
    if file_name.endswith('.ipynb'):
        src_file = os.path.join(src_dir, file_name)
        dest_file = os.path.join(dest_dir, file_name)
        shutil.copy2(src_file, dest_file)