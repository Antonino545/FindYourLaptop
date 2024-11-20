# Comandi per jupyter
## Per convertire un notebook in python:
```bash
jupyter nbconvert --to script <notebook>.ipynb
```
# Comandi per conda
## Per exportare il conda environment:
```bash
conda env export > environment.yml
```
## Per importare un conda environment(se vuoil cambiare nome, cambia nel file environment.yml prima di eseguire il comando):
```bash
conda env create -f environment.yml
```
## Per attivare un conda environment:
```bash
conda activate <env_name>
```

## Per salvare i paccchetti installati :
```bash
pipreqs ./TesiLaptop && pipreqs ./Data\ Analytics
```