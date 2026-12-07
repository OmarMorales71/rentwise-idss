RentWise PW3 delivery structure
===============================

Required final-delivery folders:

Documentation/   Final report PDF and supporting documentation.
Data/            Raw and preprocessed datasets used by the models.
Models/          Readable model artifacts, parameters, and visualisations.
Source/          Source-code copy for the final ZIP.
Demo/            3-5 minute demonstration video.
Presentation/    Public-presentation slides (maximum 15 slides).

Current working directories are intentionally kept in their original locations
so that the project continues to run:

  report/         LaTeX source, PDF, figures, and results documentation
  dataset/        Dataset instructions and generated local data
  rentwise/       IDSS implementation
  scripts/        Preprocessing, modelling, validation, and use-case scripts
  app/            Streamlit interface
  tests/          Automated tests

The new delivery folders contain README files describing what still needs to
be copied into the final ZIP. The raw dataset, processed CSV, model artifacts,
presentation, and demo video are not yet included here.

To run the project from the repository root:

  .venv/bin/python -m pytest -q
  .venv/bin/streamlit run app/streamlit_app.py
