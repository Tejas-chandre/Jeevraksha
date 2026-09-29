import React, { useState } from "react";

const LogFieldCaseForm = ({
  onSubmit,
  onCancel,
}) => {
  const [form, setForm] = useState({
    farmerName: "",
    village: "",
    species: "Cattle",
    animalId: "",
    priority: "Medium",
    reportedIssue: "",
    symptoms: "",
  });

  const handleChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (
      !form.farmerName.trim() ||
      !form.village.trim() ||
      !form.reportedIssue.trim()
    ) {
      return;
    }

    onSubmit(form);
  };

  return (
    <>
      <style>{`
        .jr-new-case-overlay {
          position: fixed;
          inset: 0;
          z-index: 10001;
          background: rgba(15, 23, 42, 0.62);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .jr-new-case-modal {
          width: min(620px, 100%);
          max-height: 92vh;
          overflow-y: auto;
          background: #ffffff;
          border-radius: 20px;
          box-shadow: 0 25px 70px rgba(15, 23, 42, 0.25);
        }

        .jr-new-case-header {
          padding: 22px 24px;
          border-bottom: 1px solid #e5e7eb;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .jr-new-case-header h3 {
          margin: 0;
          color: #102a43;
          font-size: 21px;
          font-weight: 800;
        }

        .jr-new-case-header p {
          margin: 5px 0 0;
          color: #64748b;
          font-size: 13px;
        }

        .jr-new-case-close {
          width: 36px;
          height: 36px;
          border: none;
          border-radius: 9px;
          background: #f1f5f9;
          color: #334155;
          cursor: pointer;
          font-size: 18px;
        }

        .jr-new-case-body {
          padding: 24px;
        }

        .jr-new-case-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }

        .jr-new-case-field.full {
          grid-column: 1 / -1;
        }

        .jr-new-case-label {
          display: block;
          margin-bottom: 7px;
          color: #334155;
          font-size: 13px;
          font-weight: 750;
        }

        .jr-new-case-required {
          color: #dc2626;
        }

        .jr-new-case-input {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 11px 12px;
          background: #ffffff;
          color: #102a43;
          font-size: 14px;
          font-family: inherit;
          outline: none;
        }

        .jr-new-case-input:focus {
          border-color: #00a651;
          box-shadow: 0 0 0 3px rgba(0, 166, 81, 0.1);
        }

        textarea.jr-new-case-input {
          min-height: 95px;
          resize: vertical;
        }

        .jr-new-case-footer {
          margin-top: 22px;
          padding-top: 18px;
          border-top: 1px solid #e5e7eb;
          display: flex;
          justify-content: flex-end;
          gap: 10px;
        }

        .jr-new-case-cancel {
          border: 1px solid #dbe4ec;
          background: #ffffff;
          color: #102a43;
          border-radius: 9px;
          padding: 10px 16px;
          font-size: 13px;
          font-weight: 750;
          cursor: pointer;
        }

        .jr-new-case-save {
          border: 1px solid #00a651;
          background: #00a651;
          color: #ffffff;
          border-radius: 9px;
          padding: 10px 17px;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }

        .jr-new-case-save:hover {
          background: #008f45;
        }

        @media (max-width: 600px) {
          .jr-new-case-grid {
            grid-template-columns: 1fr;
          }

          .jr-new-case-field.full {
            grid-column: auto;
          }
        }
      `}</style>

      <div
        className="jr-new-case-overlay"
        onMouseDown={(e) => {
          if (
            e.target === e.currentTarget
          ) {
            onCancel();
          }
        }}
      >

        <div className="jr-new-case-modal">

          {/* HEADER */}
          <div className="jr-new-case-header">

            <div>
              <h3>
                Log New Field Case
              </h3>

              <p>
                Record a livestock health issue for field verification.
              </p>
            </div>

            <button
              type="button"
              className="jr-new-case-close"
              onClick={onCancel}
            >
              ✕
            </button>

          </div>

          {/* FORM */}
          <form
            className="jr-new-case-body"
            onSubmit={handleSubmit}
          >

            <div className="jr-new-case-grid">

              {/* FARMER */}
              <div className="jr-new-case-field full">

                <label className="jr-new-case-label">
                  Farmer Name{" "}
                  <span className="jr-new-case-required">
                    *
                  </span>
                </label>

                <input
                  type="text"
                  className="jr-new-case-input"
                  placeholder="e.g. Ramesh Patil"
                  value={form.farmerName}
                  onChange={(e) =>
                    handleChange(
                      "farmerName",
                      e.target.value
                    )
                  }
                  required
                />

              </div>

              {/* VILLAGE */}
              <div className="jr-new-case-field">

                <label className="jr-new-case-label">
                  Village{" "}
                  <span className="jr-new-case-required">
                    *
                  </span>
                </label>

                <input
                  type="text"
                  className="jr-new-case-input"
                  placeholder="e.g. Sinnar"
                  value={form.village}
                  onChange={(e) =>
                    handleChange(
                      "village",
                      e.target.value
                    )
                  }
                  required
                />

              </div>

              {/* SPECIES */}
              <div className="jr-new-case-field">

                <label className="jr-new-case-label">
                  Species
                </label>

                <select
                  className="jr-new-case-input"
                  value={form.species}
                  onChange={(e) =>
                    handleChange(
                      "species",
                      e.target.value
                    )
                  }
                >
                  <option value="Cattle">
                    Cattle
                  </option>

                  <option value="Buffalo">
                    Buffalo
                  </option>

                  <option value="Goat">
                    Goat
                  </option>

                  <option value="Sheep">
                    Sheep
                  </option>

                  <option value="Pig">
                    Pig
                  </option>

                  <option value="Poultry">
                    Poultry
                  </option>

                  <option value="Fish">
                    Fish
                  </option>

                </select>

              </div>

              {/* ANIMAL ID */}
              <div className="jr-new-case-field">

                <label className="jr-new-case-label">
                  Animal ID / Tag Number
                </label>

                <input
                  type="text"
                  className="jr-new-case-input"
                  placeholder="e.g. TAG-102"
                  value={form.animalId}
                  onChange={(e) =>
                    handleChange(
                      "animalId",
                      e.target.value
                    )
                  }
                />

              </div>

              {/* PRIORITY */}
              <div className="jr-new-case-field">

                <label className="jr-new-case-label">
                  Priority
                </label>

                <select
                  className="jr-new-case-input"
                  value={form.priority}
                  onChange={(e) =>
                    handleChange(
                      "priority",
                      e.target.value
                    )
                  }
                >
                  <option value="High">
                    High / Urgent
                  </option>

                  <option value="Medium">
                    Medium
                  </option>

                  <option value="Low">
                    Low
                  </option>

                </select>

              </div>

              {/* HEALTH ISSUE */}
              <div className="jr-new-case-field full">

                <label className="jr-new-case-label">
                  Reported Health Issue{" "}
                  <span className="jr-new-case-required">
                    *
                  </span>
                </label>

                <input
                  type="text"
                  className="jr-new-case-input"
                  placeholder="e.g. Fever, loss of appetite, swelling..."
                  value={form.reportedIssue}
                  onChange={(e) =>
                    handleChange(
                      "reportedIssue",
                      e.target.value
                    )
                  }
                  required
                />

              </div>

              {/* SYMPTOMS */}
              <div className="jr-new-case-field full">

                <label className="jr-new-case-label">
                  Symptoms / Field Observation
                </label>

                <textarea
                  className="jr-new-case-input"
                  placeholder="Describe observed symptoms, duration, behaviour changes, etc."
                  value={form.symptoms}
                  onChange={(e) =>
                    handleChange(
                      "symptoms",
                      e.target.value
                    )
                  }
                />

              </div>

            </div>

            {/* FOOTER */}
            <div className="jr-new-case-footer">

              <button
                type="button"
                className="jr-new-case-cancel"
                onClick={onCancel}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="jr-new-case-save"
              >
                Save & Assign Case
              </button>

            </div>

          </form>

        </div>

      </div>
    </>
  );
};

export default LogFieldCaseForm;