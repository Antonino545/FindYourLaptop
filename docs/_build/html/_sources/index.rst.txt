Documentazione Tesi
==================

Questa tesi si concentra sull'analisi dei laptop, con particolare attenzione alla creazione di prototipi per ciascuna categoria di laptop. Utilizzando un dataset di laptop, vengono effettuate operazioni di pulizia dei dati, analisi delle proprietà dei laptop e costruzione automatica di prototipi per ogni categoria.

Il lavoro si sviluppa in vari moduli che trattano la pulizia dei dati, l'analisi dei dati e la generazione dei prototipi. Ogni modulo ha funzioni specifiche e sottoclassi che facilitano l'elaborazione dei dati.

.. toctree::
   :maxdepth: 2
   :caption: Contenuti:

   laptops/index
   analytics/index

Moduli
======

Laptop Prototypes
================

Questo modulo contiene le funzioni per la creazione e gestione dei prototipi per ciascuna categoria di laptop.

.. automodule:: TesiLaptop.prototype_laptop.LaptopCategory_Prototypes
   :members:
   :undoc-members:
   :show-inheritance:

Data Analytics
=============

Questo modulo si occupa dell'analisi dei dati relativi ai laptop, con funzioni per calcolare statistiche e creare visualizzazioni.

.. automodule:: data_analytics.Laptop_Data_Analytics
   :members:
   :undoc-members:
   :show-inheritance:

Data Cleaning
=============

Questo modulo è dedicato alla pulizia dei dati, con funzioni per rimuovere rumore, formattare e correggere i dati.

.. automodule:: data_analytics.Laptop_Data_Cleaning
   :members:
   :undoc-members:
   :show-inheritance:
