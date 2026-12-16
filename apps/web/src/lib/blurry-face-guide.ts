export const BLURRY_FACE_GUIDE = [
  {
    heading: 'Can a blurry face be made clearer?',
    paragraphs: [
      'Sometimes. If you’re wondering how to unblur a photo of someone you know, start by asking what you can still see. A slightly soft portrait may be easier to view after enhancement if you can already recognize the person and make out their features.',
      'AI can make existing outlines look more distinct, but it can also fill gaps with plausible details. It cannot guarantee that a newly visible eyelash, tooth or crease was really there. If motion has smeared the features together or the face occupies only a few pixels, there may be too little information to judge the result.'
    ]
  },
  {
    heading: 'Check the eyes and nearby edges before you start',
    paragraphs: [
      'Open the original file rather than a screenshot or a copy from a messaging app. Zoom in until you can compare both eyes. Can you follow the upper eyelids and see which way the person is looking? Now trace an eyebrow, the rim of a pair of glasses or the hairline.',
      'Look for a second faint outline or a streak running in the same direction along several edges. That can be a clue that the camera or the person moved. If the background looks crisp but the eyes and eyebrows look soft, the camera may have focused behind the face.',
      'Before you try to unblur photo details, note which features you can distinguish with confidence. Those are the details to check again after enhancement.'
    ]
  },
  {
    heading: 'When to retake, rescan or try face enhancement',
    paragraphs: [
      'Retake the portrait if you can recreate the moment. Move into brighter, even light, steady the camera and tap the nearer eye to set focus. Take a few shots and compare the eyes before choosing one. A new photograph can capture facial detail that the first shot missed.',
      'Rescan if the paper print looks sharper than the digital copy. Compare the same eye or glasses frame on the print and on screen. If you can see a distinct edge on paper that is missing from the file, a fresh scan can capture that information directly. Keep the full scan untouched and work from a duplicate.',
      'Try face enhancement if the only copy left is soft but the person is still recognizable. If you’re deciding how to restore blurry face photos from an album, begin with one representative portrait. Keep the original, choose a working copy in Face Enhancer on this page, review the processing details and confirm when ready.'
    ]
  },
  {
    heading: 'One real portrait, before and after',
    paragraphs: [
      'Start with the original portrait. Pick one edge near an eye that you can follow, then look at exactly the same area in the enhanced version. Keep the face the same size on screen so that a larger view does not give a false impression of sharper detail.',
      'Ask two separate questions: Is the outline easier to see? Does it still follow the shape you could see in the original? Treat any detail visible only in the enhanced copy as a possible reconstruction.'
    ]
  },
  {
    heading: 'Did the expression change?',
    paragraphs: [
      'Compare the original and the result side by side at the same zoom level. Check the shape of each eye, how far it opens and the direction of the gaze. Then compare the corners of the mouth. Has one lifted or dropped? Does a closed mouth now look slightly open?',
      'Zoom back out to see the whole face. A small change around the eyes or mouth can turn a quiet expression into a smile. Check familiar features such as the eyebrow shape and hairline as well.',
      'If the expression has changed, the person looks less like themselves or the original is too blurry to tell, prefer the original. Save any enhanced version separately and never overwrite the source photo.'
    ]
  }
] as const;
