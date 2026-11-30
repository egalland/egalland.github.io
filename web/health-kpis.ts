import type { ActivityLog, DailyLog } from '../app/bodyos-types';

const metrics = {
  sleep: { title: 'Sommeil', unit: 'h', color: '#b3a7ff', average: true },
  steps: { title: 'Pas', unit: 'pas', color: '#d5ec72', average: true },
  distance: { title: 'Distance', unit: 'km', color: '#78e2c3', average: false },
  calories: { title: 'Énergie des activités', unit: 'kcal', color: '#ffaf81', average: false },
} as const;

type Metric = keyof typeof metrics;
type Day = { date: string; values: Partial<Record<Metric, number>> };
type Journal = Pick<DailyLog, 'logDate' | 'steps' | 'sleepHours'>;
type Activity = Pick<ActivityLog, 'activityDate' | 'distanceKm' | 'calories'>;

const metricKeys: Metric[] = ['sleep', 'steps', 'distance', 'calories'];
const dateLabel = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const numberLabel = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function buildDays(logs: Journal[], activities: Activity[], today: string, count: number): Day[] {
  const end = new Date(today + 'T00:00:00Z');
  const days = Array.from({ length: count }, (_, index): Day => {
    const date = new Date(end);
    date.setUTCDate(end.getUTCDate() - count + index + 1);
    return { date: date.toISOString().slice(0, 10), values: {} };
  });
  const dates = new Map(days.map(day => [day.date, day.values]));
  for (const log of logs) {
    const day = dates.get(log.logDate);
    if (!day) continue;
    if (log.sleepHours !== null) day.sleep = log.sleepHours;
    if (log.steps !== null) day.steps = log.steps;
  }
  for (const activity of activities) {
    const day = dates.get(activity.activityDate);
    if (!day) continue;
    if (activity.distanceKm !== null) day.distance = (day.distance ?? 0) + activity.distanceKm;
    if (activity.calories !== null) day.calories = (day.calories ?? 0) + activity.calories;
  }
  return days;
}

function summarize(days: Day[], key: Metric) {
  const values = days.flatMap(({ values }) => values[key] === undefined ? [] : [values[key]]);
  const sum = values.reduce((total, value) => total + value, 0);
  return { count: values.length, value: values.length ? sum / (metrics[key].average ? values.length : 1) : null };
}

function display(key: Metric, value: number | null) {
  return value === null ? '—' : `${numberLabel.format(value)} ${metrics[key].unit}`;
}

function choose<T>(label: string, items: T[], selected: T, name: (item: T) => string, change: (item: T) => void) {
  const group = element('div', undefined, 'health-picker');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  for (const item of items) {
    const button = element('button', name(item));
    button.type = 'button';
    button.setAttribute('aria-pressed', String(item === selected));
    button.addEventListener('click', () => change(item));
    group.append(button);
  }
  return group;
}

function showChart(body: HTMLElement, days: Day[], key: Metric) {
  const metric = metrics[key];
  const totals = summarize(days, key);
  const detail = element('p', undefined, 'health-detail');
  detail.setAttribute('aria-live', 'polite');
  const summary = `${display(key, totals.value)} · ${totals.count}/${days.length} jours renseignés`;
  detail.textContent = totals.count ? summary : 'Aucune mesure pour cet indicateur sur la période.';
  body.style.setProperty('--health-accent', metric.color);
  body.replaceChildren(detail);
  if (!totals.count) return;

  const chart = element('div', undefined, 'health-chart');
  chart.style.setProperty('--health-days', String(days.length));
  chart.setAttribute('role', 'group');
  chart.setAttribute('aria-label', metric.title + ' par jour');
  const maximum = Math.max(1, ...days.map(day => day.values[key] ?? 0));
  for (const day of days) {
    const value = day.values[key];
    if (value === undefined) {
      chart.append(element('span', undefined, 'health-no-data'));
      continue;
    }
    const label = `${dateLabel.format(new Date(day.date))} · ${display(key, value)}`;
    const bar = element('button', undefined, 'health-bar');
    bar.type = 'button';
    bar.title = label;
    bar.setAttribute('aria-label', label);
    bar.style.setProperty('--health-height', `${value / maximum * 100}%`);
    bar.addEventListener('click', () => { detail.textContent = label; });
    chart.append(bar);
  }
  const axis = element('div', undefined, 'health-axis');
  axis.append(element('span', dateLabel.format(new Date(days[0].date))), element('span', dateLabel.format(new Date(days.at(-1)!.date))));
  body.append(chart, axis);
}

export function healthInsights(logs: Journal[], activities: Activity[], today: string, openKpis?: () => void) {
  const section = element('section', undefined, 'health-insights');
  const heading = element('div', undefined, 'health-heading');
  heading.append(element('h2', openKpis ? 'Tendances santé · 14 jours' : 'Tendances du carnet'));
  if (openKpis) {
    const button = element('button', 'Voir les KPI', 'primary');
    button.type = 'button';
    button.addEventListener('click', openKpis);
    heading.append(button);
  }
  const periodControls = element('div');
  const tiles = element('div', undefined, 'tiles');
  const card = element('div', undefined, 'health-card');
  const metricControls = element('div');
  const body = element('div', undefined, 'health-plot');
  let period = openKpis ? 14 : 30;
  let metric: Metric | undefined;
  card.append(metricControls, body);
  section.append(heading);
  if (!openKpis) section.append(periodControls, tiles);
  section.append(card);

  function render() {
    const focusLabel = document.activeElement?.textContent;
    const restoreFocus = section.contains(document.activeElement);
    const days = buildDays(logs, activities, today, period);
    const key = metric ?? metricKeys.find(item => summarize(days, item).count > 0) ?? 'sleep';
    if (!openKpis) {
      periodControls.replaceChildren(choose('Période', [7, 30, 90], period, count => count + ' jours', count => {
        period = count;
        render();
      }));
      tiles.replaceChildren(...metricKeys.map(item => {
        const tile = element('div', undefined, 'tile');
        const { value, count } = summarize(days, item);
        const label = metrics[item].title + (metrics[item].average ? ' · moyenne' : ' · total');
        tile.append(element('strong', display(item, value)), element('span', `${label} · ${count}/${period} j`));
        return tile;
      }));
    }
    metricControls.replaceChildren(choose('Indicateur', metricKeys, key, item => metrics[item].title, item => {
      metric = item;
      render();
    }));
    showChart(body, days, key);
    if (restoreFocus) Array.from(section.querySelectorAll('button')).find(button => button.textContent === focusLabel)?.focus();
  }

  render();
  return section;
}
