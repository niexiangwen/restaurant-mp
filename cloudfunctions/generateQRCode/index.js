// cloudfunctions/generateQRCode/index.js
// 生成带参数的小程序码
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event, context) => {
  const { page, scene } = event

  try {
    // 调用微信接口生成小程序码
    const result = await cloud.openapi.wxacode.getUnlimited({
      scene,
      page,
      check_path: false,
      width: 280,
      auto_color: false,
      line_color: { r: 0, g: 0, b: 0 }
    })

    if (result.errCode !== 0 && result.errCode !== undefined) {
      return { code: -1, msg: result.errMsg }
    }

    // 将二维码图片上传到云存储
    const cloudPath = `qrcodes/${page.replace(/\//g, '_')}_${scene}.png`
    const uploadRes = await cloud.uploadFile({
      cloudPath,
      fileContent: result.buffer
    })

    // 获取临时访问链接
    const fileRes = await cloud.getTempFileURL({
      fileList: [uploadRes.fileID]
    })

    return {
      code: 0,
      fileID: uploadRes.fileID,
      codeUrl: fileRes.fileList[0].tempFileURL
    }
  } catch (e) {
    console.error('生成二维码失败', e)
    return { code: -1, msg: e.message }
  }
}
