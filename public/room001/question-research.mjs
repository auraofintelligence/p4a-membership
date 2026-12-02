export const windows = {30:'Last 30 days',90:'Last 90 days',365:'Last 365 days'};
const icons = {question:0, handover:1, incoming:2, search:3, evidence:4, report:5};
export function actionIcon(name) {
  return '<span class="action-sprite a'+icons[name]+'" aria-hidden="true"></span>';
}

export function reportView(report, mayWrite, e) {
  const coverage = report.coverage.map(source =>
    '<li><a href="'+e(source.homepage)+'" target="_blank" rel="noopener noreferrer">'+e(source.name)+'</a> · '+
    e(source.status)+(source.count?' · '+e(source.count)+' entries · oldest '+e(source.oldest):'')+'</li>').join('');
  const findings = report.findings.map((item,index) =>
    '<li><a href="'+e(item.url)+'" target="_blank" rel="noopener noreferrer">'+e(item.title)+'</a>'+
    '<p>'+e(item.day)+' · '+e(item.publisher)+' · '+e(item.kind)+'</p>'+
    (mayWrite?'<button class="button secondary" type="button" data-action="review-finding" data-id="'+index+'">'+actionIcon('evidence')+'Check evidence</button>':'')+'</li>').join('');
  return '<h3>'+actionIcon('report')+'Research report</h3><p>'+e(report.topic)+' · '+e(windows[report.days])+' · checked '+e(report.checkedAt.slice(0,10))+'</p>'+
    '<details><summary>Coverage and limits</summary><ul>'+coverage+'</ul><p>Results match words in feed titles and descriptions. The dates and counts describe the entries available in these feeds.</p></details>'+
    (findings?'<p>'+e(report.matches)+' matching entries · up to eight shown</p><ul class="research-results">'+findings+'</ul>':'<p>No matches in the available feeds for these terms.</p>');
}

export function showsView(shows, e) {
  return '<h3>Potential podcast sources</h3><p>Open a show and check its original episodes for relevant guests or crossovers.</p>'+
    (shows.length?'<ul class="research-results">'+shows.map(show=>'<li><a href="'+e(show.url)+'" target="_blank" rel="noopener noreferrer">'+e(show.title)+'</a> · '+e(show.publisher)+'</li>').join('')+'</ul>':'<p>No shows returned for these words.</p>');
}
