// Read public Sheets data, including file-chip URLs, when an API key is configured.
async function readSheetWithChips(spreadsheetId,sheetName,apiKey){
 const range="'"+sheetName.replace(/'/g,"''")+"'!A:H";
 const params=new URLSearchParams({ranges:range,fields:'sheets(data(rowData(values(formattedValue,effectiveValue,hyperlink,chipRuns))))',key:apiKey});
 const response=await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?${params}`);
 if(!response.ok)throw new Error('Sheets API request failed');
 const data=await response.json(),rows=data.sheets?.[0]?.data?.[0]?.rowData;
 if(!rows?.length)throw new Error('Sheet headers missing');
 const value=cell=>cell?.effectiveValue?.stringValue??cell?.effectiveValue?.numberValue??cell?.effectiveValue?.boolValue??'';
 const cols=Array.from({length:8},(_,i)=>({label:String(rows[0].values?.[i]?.formattedValue??value(rows[0].values?.[i])).trim()}));
 return {status:'ok',table:{cols,rows:rows.slice(1).map(row=>({c:Array.from({length:8},(_,i)=>{
  const cell=row.values?.[i]||{},chipUrl=cell.chipRuns?.find(run=>run.chip?.richLinkProperties?.uri)?.chip.richLinkProperties.uri;
  const v=chipUrl||cell.hyperlink||value(cell);
  return {v,f:chipUrl||cell.hyperlink||cell.formattedValue||String(v)};
 })}))}};
}
