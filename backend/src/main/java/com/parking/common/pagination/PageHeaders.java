package com.parking.common.pagination;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;

/** Shared pagination headers for list endpoints that keep list-shaped response bodies. */
public final class PageHeaders {

    public static final String TOTAL_COUNT = "X-Total-Count";
    public static final String PAGE = "X-Page";
    public static final String PAGE_SIZE = "X-Page-Size";

    private PageHeaders() {}

    public static HttpHeaders from(Page<?> page) {
        HttpHeaders headers = new HttpHeaders();
        headers.set(TOTAL_COUNT, String.valueOf(page.getTotalElements()));
        headers.set(PAGE, String.valueOf(page.getNumber()));
        headers.set(PAGE_SIZE, String.valueOf(page.getSize()));
        return headers;
    }

    public static HttpHeaders single(int total, int page, int size) {
        HttpHeaders headers = new HttpHeaders();
        headers.set(TOTAL_COUNT, String.valueOf(total));
        headers.set(PAGE, String.valueOf(page));
        headers.set(PAGE_SIZE, String.valueOf(size));
        return headers;
    }
}
