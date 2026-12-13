RentWise PW3 delivery structure
===============================

Required final-delivery folders:

Documentation/   Final report source/PDF, figures, and time-sheet evidence.
Data/            Raw and processed CSV files plus cleaning report.
Models/          Readable model code, results, parameters, and visualisations.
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

The delivery folders now contain copies of the report, figures, model code and
results, source code, and the raw and processed CSV data used by the models.
Presentation and demo materials remain separate deliverables.

To run the project from the repository root:

  .venv/bin/python -m pytest -q
  .venv/bin/streamlit run app/streamlit_app.py
