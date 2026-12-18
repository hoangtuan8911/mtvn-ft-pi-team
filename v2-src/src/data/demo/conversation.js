// Dữ liệu mẫu tab Trao đổi: nhóm team (có tin giao việc, đang có 1 phiếu đề xuất xóa) + một chat riêng admin–gary.
export default function () {
  const at = (d, h, m) => new Date(2026, 11, d, h, m).toISOString()
  const team = [
    { id: 'cv_demo_1', by: 'Admin Demo', byLogin: 'admin', text: 'Chào cả team, tuần này ưu tiên các job PM quá hạn.', at: at(15, 8, 5), assignTo: '' },
    { id: 'cv_demo_2', by: 'Gary Do', byLogin: 'gary', text: 'Em nhận 2 job PM ở Bình Dương.\nThứ 4 em đi.', at: at(15, 8, 20), assignTo: '' },
    { id: 'cv_demo_3', by: 'Admin Demo', byLogin: 'admin', text: 'Gửi report X-ray cho khách trước thứ 6 nhé @gary', at: at(16, 9, 0), assignTo: 'gary' },
  ]
  const dm = [
    { id: 'cv_demo_4', by: 'Gary Do', byLogin: 'gary', text: 'Anh ơi, em xin nghỉ chiều thứ 5.', at: at(17, 14, 2), assignTo: '' },
    { id: 'cv_demo_5', by: 'Admin Demo', byLogin: 'admin', text: 'OK em.', at: at(17, 14, 10), assignTo: '' },
  ]
  return {
    conversations: {
      threads: [
        {
          id: 'team', type: 'group', title: 'Tất cả tài khoản', members: ['admin', 'gary'],
          lastText: team[2].text.slice(0, 80), lastAt: team[2].at, lastBy: 'Admin Demo', deleteVotes: { gary: true },
        },
        {
          id: 'dm_admin__gary', type: 'dm', title: 'Gary Do', members: ['admin', 'gary'],
          lastText: 'OK em.', lastAt: dm[1].at, lastBy: 'Admin Demo', deleteVotes: {},
        },
      ],
      messages: { team, dm_admin__gary: dm },
    },
  }
}
