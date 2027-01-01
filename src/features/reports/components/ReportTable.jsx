import { useState } from "react";
import { FileText, Maximize2, Minimize2 } from "lucide-react";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { getCellValue, isMoneyCell } from "../utils/reportHelpers";

export default function ReportTable({ rows = [], columns = [], offset = 0, total = rows.length, title, businessName, periodLabel, sample = false, page = 1, pages = 1 }) {
  const { t } = useLanguage();
  const [actualSize, setActualSize] = useState(false);
  const landscape = columns.length > 5;

  return <div className="report-paper-viewer">
    <div className="report-paper-tools">
      <div><FileText size={16}/><strong>{t("A4 sheet preview")}</strong><span>{landscape ? "297 × 210 mm" : "210 × 297 mm"} · {t(landscape ? "Landscape" : "Portrait")}</span></div>
      <button type="button" className="report-secondary" aria-pressed={actualSize} onClick={() => setActualSize(value => !value)}>
        {actualSize ? <Minimize2 size={14}/> : <Maximize2 size={14}/>}
        {t(actualSize ? "Fit width" : "Actual size")}
      </button>
    </div>
    <div className="report-paper-stage" data-actual-size={actualSize} data-orientation={landscape ? "landscape" : "portrait"} tabIndex={0} aria-label={t("A4 report preview")}>
      <div className="report-paper-frame">
        <article className="report-paper" aria-label={title + " A4"}>
          <header className="report-paper-header">
            <div className="report-paper-brand">JalVyapar <span>by Amrit Jal</span></div>
            <span className="report-paper-source" data-sample={sample}>{sample ? "SAMPLE" : t("Live business records")}</span>
            <h3>{title}</h3>
            <p>{sample ? t("Sample business") : businessName || t("Business report")}</p>
            <p>{periodLabel}</p>
          </header>
          <div className="report-paper-body">
            <div className="report-paper-meta"><b>{t("Report details")}</b><span>{total} {t("records")}</span></div>
            <div className="report-paper-table-scroll" tabIndex={0} aria-label={t("Report records")}>
              <table className="report-paper-table">
                <thead><tr><th scope="col">#</th>{columns.map(([key, label]) => <th key={key} scope="col">{t(label)}</th>)}</tr></thead>
                <tbody>
                  {rows.map((row, index) => <tr key={index}>
                    <td>{offset + index + 1}</td>
                    {columns.map(([key]) => <td key={key} data-numeric={isMoneyCell(row, key)}>{getCellValue(row, key)}</td>)}
                  </tr>)}
                  {!rows.length && <tr><td colSpan={columns.length + 1}>{t("No records found")}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          {sample && <div className="report-paper-watermark" aria-hidden="true">SAMPLE</div>}
          <footer className="report-paper-footer">
            <span>{sample ? t("Sample only · Not actual business records") : "JalVyapar · " + t("Business report")}</span>
            <span>{t("Page")} {page} / {pages}</span>
          </footer>
        </article>
      </div>
    </div>
    <p className="report-paper-note">{rows.length ? offset+1 : 0}–{offset + rows.length} / {total} {t("records")} · {t("A4 layout preview. Download PDF for final print pagination.")}</p>
  </div>;
}