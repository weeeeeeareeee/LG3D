export const hudIcons = {
  deviceRobot: "/lanhu/original-device-dog.png",
  deviceDog: "/lanhu/original-device-uav.png",
  deviceUav: "/lanhu/original-device-robot.png",
  actionCamera: "/lanhu/original-action-camera.png",
  actionSpeak: "/lanhu/original-action-broadcast.png",
  actionRecord: "/lanhu/original-action-record.png",
  actionLocation: "/lanhu/original-action-location.png",
  actionSignal: "/lanhu/original-action-wifi.png",
  actionPause: "/lanhu/original-action-pause.png",
  actionPlay: "/lanhu/original-action-play.png",
  actionPower: "/lanhu/original-action-power.png",
  logDone: "/lanhu/action-task-muted.png",
  logDoing: "/lanhu/action-task-active.png",
  logNotice: "/lanhu/status-alert-gray.png",
  logWarning: "/lanhu/status-alert-orange.png",
};

export const deviceTypeIcons = {
  robot: hudIcons.deviceRobot,
  dog: hudIcons.deviceDog,
  uav: hudIcons.deviceUav,
};

export const deviceActionIcons = [
  { src: hudIcons.actionRecord, label: "巡检记录" },
  { src: hudIcons.actionSpeak, label: "远程喊话" },
  { src: hudIcons.actionSignal, label: "网络状态" },
  { src: hudIcons.actionCamera, label: "实时画面" },
  { src: hudIcons.actionLocation, label: "设备定位" },
];

export const robotActionIcons = [
  ...deviceActionIcons,
  { src: hudIcons.actionPause, label: "暂停任务" },
];
