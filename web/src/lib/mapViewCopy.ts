import type { Lang } from './i18n'
const ko = {
  mapType: '지도 종류', streetMap: '일반 지도', parkMap: '공원 지도', roadview: '로드뷰', roadviewTitle: '이 위치를 카카오 로드뷰에서 보기', roadviewNote: '로드뷰 촬영 지점이 있는 구간만 볼 수 있어요.',
  compass: '기기 방향 켜기·끄기', device: '기기 방향', magnetic: '기기 방향·자북', travel: '이동 방향', virtual: '가상 시선 방향', noHeading: '방향 정보 없음',
  waiting: '방향 확인 중 · 휴대폰을 수평에 가깝게 들어주세요', denied: '방향 권한이 허용되지 않았어요', unavailable: '이 기기의 방향 센서 정보를 받지 못했어요', enable: '방향 켜기',
  viewDirection: '가상 바라보는 방향', rotateLeft: '시선을 왼쪽으로 45도', rotateRight: '시선을 오른쪽으로 45도', alignPath: '경로 방향으로',
  tileError: '일반 지도 배경을 불러오지 못했어요. 공원 지도는 계속 사용할 수 있어요.',
}
export const MAP_VIEW_COPY: Record<Lang, typeof ko> = {
  ko,
  en: { mapType: 'Map style', streetMap: 'Street map', parkMap: 'Park map', roadview: 'Street view', roadviewTitle: 'Open this location in Kakao Roadview', roadviewNote: 'Only places with panorama coverage can be shown.', compass: 'Enable or disable device heading', device: 'Device heading', magnetic: 'Device heading · magnetic', travel: 'Direction of travel', virtual: 'Virtual facing direction', noHeading: 'Heading unavailable', waiting: 'Checking heading · Hold your phone nearly flat', denied: 'Heading permission was denied', unavailable: 'No device heading received', enable: 'Enable heading', viewDirection: 'Virtual facing direction', rotateLeft: 'Turn view left by 45 degrees', rotateRight: 'Turn view right by 45 degrees', alignPath: 'Face along route', tileError: 'Street map background could not load. The park map is still available.' },
  ja: { mapType: '地図の種類', streetMap: '通常の地図', parkMap: '公園の地図', roadview: 'ロードビュー', roadviewTitle: 'この位置をカカオのロードビューで表示', roadviewNote: 'パノラマ撮影地点がある区間のみ表示できます。', compass: '端末の方向をオン・オフ', device: '端末の方向', magnetic: '端末の方向・磁北', travel: '移動方向', virtual: '仮想の視線方向', noHeading: '方向情報なし', waiting: '方向を確認中・端末を水平に近づけてください', denied: '方向の権限が許可されていません', unavailable: '端末の方向情報を取得できません', enable: '方向をオン', viewDirection: '仮想の視線方向', rotateLeft: '視線を左に45度', rotateRight: '視線を右に45度', alignPath: 'ルートの方向へ', tileError: '通常の地図を読み込めません。公園の地図は利用できます。' },
  zh: { mapType: '地图类型', streetMap: '普通地图', parkMap: '公园地图', roadview: '街景', roadviewTitle: '在Kakao街景中查看此位置', roadviewNote: '仅可查看有全景拍摄点的路段。', compass: '开启或关闭设备方向', device: '设备方向', magnetic: '设备方向·磁北', travel: '移动方向', virtual: '虚拟视线方向', noHeading: '无方向信息', waiting: '正在确认方向，请将手机接近水平放置', denied: '方向权限未获允许', unavailable: '未接收到设备方向信息', enable: '开启方向', viewDirection: '虚拟视线方向', rotateLeft: '视线向左转45度', rotateRight: '视线向右转45度', alignPath: '朝向路线', tileError: '无法加载普通地图，仍可使用公园地图。' },
}
