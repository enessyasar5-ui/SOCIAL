package com.startup.social.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class EventStageDTO {
    private String id;
    private String title;
    private String venue;
    private String note;
    private String transfer;
    private String startTime;
    private String endTime;
}
