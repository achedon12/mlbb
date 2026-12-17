/** Anonymous error reports on data pages. No dependency: the browser form imports it. */

export const DATA_REPORT_TEXT_MIN = 10;
export const DATA_REPORT_TEXT_MAX = 1000;
export const DATA_REPORT_CORRECTION_MAX = 300;
export const DATA_REPORT_SOURCE_MAX = 300;
export const DATA_REPORT_PATH_MAX = 200;
/** Past that, new ones wait until some are closed: a flood stops there. */
export const DATA_REPORT_OPEN_MAX = 500;

const PAGES = /^\/(?:heroes|items|emblems|spells|patch-notes)\/[a-z0-9][a-z0-9./-]*$/;

export const isReportablePath = (path: string) => path.length <= DATA_REPORT_PATH_MAX && PAGES.test(path) && !path.includes("..");
