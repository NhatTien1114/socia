import { File as ExpoFile } from 'expo-file-system'
import * as Picker from 'expo-image-picker'

export async function chooseImage() {
  const result = await Picker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    preferredAssetRepresentationMode:
      Picker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
  })
  if (result.canceled) return null
  const asset = result.assets[0]
  if (asset.fileSize && asset.fileSize > 4 * 1024 * 1024)
    throw Error('Hãy chọn ảnh nhỏ hơn 4 MB.')
  return {
    uri: asset.uri,
    name: asset.fileName || 'photo.jpg',
    type: asset.mimeType || 'image/jpeg',
  }
}
// expo/fetch reads the bytes from the picker URI when serializing FormData.
export function uploadPart(part: {
  uri: string
  name: string
  type: string
}): File {
  return new ExpoFile(part.uri) as unknown as File
}
