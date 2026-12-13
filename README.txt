RentWise PW3 delivery structure
===============================

Required final-delivery folders:

Documentation/   Final report source/PDF, figures, and time-sheet evidence.
Data/            Raw and processed CSV files plus cleaning report.
Models/          Readable model code, results, parameters, and visualisations.
Source/          Source-code copy for the final ZIP.
Demo/            3-5 minute demonstration video.
Presentation/    Public-presentation slides (maximum 15 slides).

The repository is deliberately organized around these six required folders;
`Source/` is the canonical runnable code, `Documentation/` is the canonical
report, `Data/` contains the model inputs, and `Models/` contains model outputs.
Presentation and demo materials remain separate deliverables.

To run the project:

  cd Source
  uv sync
  uv run pytest -q
  uv run streamlit run app/streamlit_app.py
