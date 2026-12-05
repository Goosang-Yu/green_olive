// Google 스프레드시트 주소의 /d/와 /edit 사이에 있는 ID를 입력하세요.
// 공지와 활동 사진은 같은 스프레드시트 또는 서로 다른 스프레드시트를 사용할 수 있습니다.
window.GREEN_OLIVE_SHEET = {
  // 스마트 칩을 읽으려면 Google Sheets API 키를 입력하세요.
  apiKey: '',

  // 기도회 공지
  notices: {
    spreadsheetId: '1G4T32hNg-BJDVOGeiJrTR0ZqWoODyHiV6HbEplEUcGM',
    sheetName: '공지',
    // 홈페이지에 기본으로 보여줄 공지 개수
    displayCount: 3,
  },

  // 기도회 활동 사진
  photos: {
    spreadsheetId: '1G4T32hNg-BJDVOGeiJrTR0ZqWoODyHiV6HbEplEUcGM',
    sheetName: '활동 사진',
    // 홈페이지 슬라이드에 담을 최대 사진 개수 (전체 갤러리는 제한 없음)
    displayCount: 10,
  },
};
