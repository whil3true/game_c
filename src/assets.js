const embedded=__GAME_ASSETS__;
export const assetURL=file=>embedded?embedded[file]:'./assets/'+file;

