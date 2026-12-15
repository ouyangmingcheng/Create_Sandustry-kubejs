//自定义任务 获得状态
//获得沙化状态任务
FTBQuestsEvents.customTask('64351CC4C5279E3E', event => {
    event.setCheckTimer(20); 
    event.setMaxProgress(1);
    event.setCheck((task, player) => {
        
        if (player.hasEffect('createsandustry:sandifiction')) {
            
            task.addProgress(1);
        }
    });
});
//获得幸运状态任务
FTBQuestsEvents.customTask('63BF1199C37E3F3D', event => {
    event.setCheckTimer(20); 
    event.setMaxProgress(1);
    event.setCheck((task, player) => {
        
        if (player.hasEffect('minecraft:luck')) {
            
            task.addProgress(1);
        }
    });
});
//获得袭击之兆状态任务
FTBQuestsEvents.customTask('3814BA7AD4EB7114', event => {
    event.setCheckTimer(20); 
    event.setMaxProgress(1);
    event.setCheck((task, player) => {
        
        if (player.hasEffect('minecraft:raid_omen')) {
            
            task.addProgress(1);
        }
    });
});

